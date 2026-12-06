#!/usr/bin/env node
// Package self-check. Works in a single-skill layout (SKILL.md at the root),
// which is what a skill-hub install looks like. No dependencies.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { route } from './route-lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];
const add = (ok, label, detail = '') => checks.push({ ok, label, detail });

const files = [
  'SKILL.md',
  'references/playbooks.md', 'references/principles.md',
  'references/best-practices.md', 'references/evidence-model.md', 'references/field-lessons.md',
  'scripts/preflight.mjs', 'scripts/browser-check.mjs',
  'scripts/evidence.mjs', 'scripts/install.mjs',
];
for (const f of files) add(existsSync(join(ROOT, f)), f);

// A skill installed on its own has no package root above it; both layouts count.
const up = (n) => { let p = ROOT; for (let i = 0; i < n; i++) p = dirname(p); return p; };
const findUp = (f) => [ROOT, up(1), up(2)].some((p) => existsSync(join(p, f)));
for (const f of ['plugin.json', 'README.md']) {
  add(findUp(f), `${f} (skill or package root)`);
}

const count = (file, re) => {
  const p = join(ROOT, file);
  if (!existsSync(p)) return 0;
  return readFileSync(p, 'utf8').split('\n').filter((l) => re.test(l)).length;
};
const playbooks = count('references/playbooks.md', /^## /);
const principles = count('references/principles.md', /^\*\*/);
add(playbooks === 22, 'playbooks = 22', `got ${playbooks}`);
add(principles === 24, 'principles = 24', `got ${principles}`);

const obsPath = join(ROOT, 'data/observations.jsonl');
const obs = existsSync(obsPath) ? readFileSync(obsPath, 'utf8').split('\n').filter(Boolean).length : 0;
add(obs > 0, 'evidence observations', `${obs} rows`);

const ledgers = existsSync(join(ROOT, 'references/evidence'))
  ? readdirSync(join(ROOT, 'references/evidence')).filter((f) => f.endsWith('.md')).length
  : 0;
add(ledgers > 0, 'evidence ledger generated', `${ledgers} file(s)`);

let routing = 0;
const cases = [
  ['fix the crash, repro first', 'bug-fix'],
  ['the page is slow, p99 3s', 'perf-issue'],
  ['add a dark mode toggle', 'feature'],
  ['refactor auth, behaviour must not change', 'refactoring'],
  ['why was this built this way', 'investigation'],
];
try {
  for (const [task, want] of cases) if (route(task).playbook === want) routing++;
  add(routing === cases.length, 'routing samples', `${routing}/${cases.length}`);
} catch {
  add(false, 'routing samples', 'router not importable');
}

const skillText = existsSync(join(ROOT, 'SKILL.md')) ? readFileSync(join(ROOT, 'SKILL.md'), 'utf8') : '';
add(/^## Evidence/m.test(skillText), 'SKILL.md has an evidence gate');

add(!skillText.includes('../../research'), 'SKILL.md paths stay inside the skill dir');

const words = skillText.split(/\s+/).filter(Boolean).length;
add(words <= 1100, 'SKILL.md under budget', `${words}/1100 words`);

// The multi-agent half is optional and lives in extras/. Checked when present,
// skipped (not failed) when the skill was installed on its own.
const extras = join(up(2), 'extras/multi-agent');
if (existsSync(extras)) {
  for (const f of ['orchestrate.mjs', 'evidence-gate.mjs', 'worker.md']) {
    add(existsSync(join(extras, f)), `extras/multi-agent/${f}`);
  }
  const wt = existsSync(join(extras, 'worker.md')) ? readFileSync(join(extras, 'worker.md'), 'utf8') : '';
  add(/check it is free/i.test(wt), 'worker.md: port rule');
  add(/goes in the result as its own line/i.test(wt), 'worker.md: downgrades are reported');
  add(/no output after two minutes/i.test(wt), 'worker.md: hung checks time out');
}

const bad = checks.filter((c) => !c.ok);
const w = Math.max(...checks.map((c) => c.label.length));
for (const c of checks) console.log(`${c.ok ? 'ok  ' : 'MISS'}  ${c.label.padEnd(w)}  ${c.detail}`);
console.log(`\n${checks.length - bad.length}/${checks.length} checks passed`);
process.exit(bad.length ? 1 : 0);
