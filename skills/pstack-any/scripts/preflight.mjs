#!/usr/bin/env node
// Preflight: the environment checks that failed for real at least once.
// Every check here exists because a task died on it, not because it is tidy.
//
//   node scripts/preflight.mjs [--port 8787] [--harness claude]

import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const flag = (n, d = null) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 ? argv[i + 1] : d;
};
const ports = (flag('port', '8787') || '').split(',').map((p) => Number(p.trim())).filter(Boolean);
const harnessArg = flag('harness', null);

const rows = [];
const add = (status, label, detail) => rows.push({ status, label, detail });

// 1. node
const major = Number(process.versions.node.split('.')[0]);
add(major >= 18 ? 'ok' : 'FAIL', 'node >= 18', `v${process.versions.node}`);

// 2. has a shell + curl (the evidence pipeline and every brief assume both)
for (const bin of ['curl', 'bash']) {
  let found = true;
  try { execFileSync('which', [bin], { stdio: 'ignore' }); } catch { found = false; }
  add(found ? 'ok' : 'WARN', `${bin} on PATH`, found ? '' : 'needed by briefs that verify an HTTP surface');
}

// 3. ports must be free before a brief hard-codes one
const checkPort = (port) => new Promise((resolve) => {
  const srv = createServer();
  srv.once('error', (e) => resolve(e.code === 'EADDRINUSE' ? 'occupied' : `error:${e.code}`));
  srv.once('listening', () => srv.close(() => resolve('free')));
  srv.listen(port, '127.0.0.1');
});

// 4. harness CLIs, and the headless model trap
const HARNESS = { claude: 'claude', codex: 'codex', opencode: 'opencode', pi: 'pi', hc: 'hc' };
const wanted = harnessArg ? [harnessArg] : Object.keys(HARNESS);

function claudeModelWarning() {
  const p = join(homedir(), '.claude/settings.json');
  if (!existsSync(p)) return null;
  try {
    const s = JSON.parse(readFileSync(p, 'utf8'));
    const m = s.model || s.env?.ANTHROPIC_MODEL;
    if (!m) return null;
    if (/^(auto|router)\//.test(m) || m.includes('[')) {
      return `default model "${m}" looks like a routing alias; headless (-p) may reject it — pass --model explicitly`;
    }
  } catch { /* unreadable settings is not a preflight failure */ }
  return null;
}

const main = async () => {
  for (const port of ports) {
    const state = await checkPort(port);
    add(state === 'free' ? 'ok' : 'WARN', `port ${port}`, state === 'free' ? '' : `${state} — pick another, or pass --port`);
  }

  for (const name of wanted) {
    const bin = HARNESS[name];
    if (!bin) continue;
    let found = true;
    try { execFileSync('which', [bin], { stdio: 'ignore' }); } catch { found = false; }
    add(found ? 'ok' : 'skip', `${name} CLI`, found ? '' : 'not installed here');
    if (found && name === 'claude') {
      const warn = claudeModelWarning();
      if (warn) add('WARN', 'claude headless model', warn);
    }
  }

  const w = Math.max(...rows.map((r) => r.label.length));
  for (const r of rows) console.log(`${r.status.padEnd(5)} ${r.label.padEnd(w)}  ${r.detail}`);
  const bad = rows.filter((r) => r.status === 'FAIL').length;
  const warn = rows.filter((r) => r.status === 'WARN').length;
  console.log(`\n${rows.length - bad - warn} ok, ${warn} warn, ${bad} fail`);
  process.exit(bad ? 1 : 0);
};

main();
