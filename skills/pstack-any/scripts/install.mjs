#!/usr/bin/env node
// Link this skill into every agent's skill directory.
//
//   node scripts/install.mjs                    # dry run, all harnesses
//   node scripts/install.mjs --yes              # create the links
//   node scripts/install.mjs claude alma --yes  # only these
//   node scripts/install.mjs --force --yes      # replace stale links
//
// A link is stale when it points somewhere other than this directory.

import { existsSync, lstatSync, readlinkSync, symlinkSync, unlinkSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const ROOT = resolve(join(dirname(fileURLToPath(import.meta.url)), '..'));
const HOME = homedir();

const TARGETS = {
  claude: join(HOME, '.claude/skills'),
  codex: join(HOME, '.codex/skills'),
  pi: join(HOME, '.pi/agent/skills'),
  agents: join(HOME, '.agents/skills'),
  alma: join(HOME, '.config/alma/skills'),
  codebuddy: join(HOME, '.codebuddy/skills'),
  opencode: join(HOME, '.config/opencode/skill'),
};

const argv = process.argv.slice(2);
const yes = argv.includes('--yes') || argv.includes('-y');
const force = argv.includes('--force');
const mkdir = argv.includes('--mkdir');
const named = argv.filter((a) => !a.startsWith('-'));
const names = named.length ? named : Object.keys(TARGETS);

const unknown = names.filter((n) => !TARGETS[n]);
if (unknown.length) {
  console.error(`unknown harness: ${unknown.join(', ')}\nknown: ${Object.keys(TARGETS).join(', ')}`);
  process.exit(1);
}

console.log(`package: ${ROOT}`);
console.log(`mode:    ${yes ? (force ? 'install (force)' : 'install') : 'dry run'}${mkdir ? ', create dirs' : ''}\n`);

const rows = [];
let actions = 0;

for (const name of names) {
  const dir = TARGETS[name];
  const link = join(dir, 'pstack-any');

  if (!existsSync(dir)) {
    rows.push({ name, status: 'no dir', detail: dir });
    continue;
  }

  let stat = null;
  try { stat = lstatSync(link); } catch { /* missing */ }

  if (!stat) {
    actions++;
    if (yes) {
      try { symlinkSync(ROOT, link); rows.push({ name, status: 'linked', detail: link }); }
      catch (e) { rows.push({ name, status: 'FAILED', detail: e.message }); }
    } else {
      rows.push({ name, status: 'would link', detail: link });
    }
    continue;
  }

  if (stat.isSymbolicLink()) {
    const dest = readlinkSync(link);
    if (resolve(dest) === ROOT) {
      rows.push({ name, status: 'ok', detail: 'already points here' });
    } else if (force) {
      actions++;
      if (yes) {
        try { unlinkSync(link); symlinkSync(ROOT, link); rows.push({ name, status: 'relinked', detail: `${dest} -> ${ROOT}` }); }
        catch (e) { rows.push({ name, status: 'FAILED', detail: e.message }); }
      } else {
        rows.push({ name, status: 'would relink', detail: `${dest} -> ${ROOT}` });
      }
    } else {
      rows.push({ name, status: 'stale', detail: `points to ${dest}; use --force` });
    }
  } else {
    rows.push({ name, status: 'blocked', detail: 'a real directory sits there; move it first' });
  }
}

const w = Math.max(...rows.map((r) => r.name.length), 7);
for (const r of rows) console.log(`${r.name.padEnd(w)}  ${r.status.padEnd(12)} ${r.detail}`);

if (!yes) {
  console.log(`\nDry run. ${actions} change(s). Re-run with --yes to apply.`);
} else {
  console.log(`\n${actions} change(s) applied. Start a new session: harnesses scan skills at startup.`);
}

const stale = rows.filter((r) => r.status === 'stale' || r.status === 'blocked');
if (stale.length) console.log(`attention: ${stale.map((r) => r.name).join(', ')} needs a manual step.`);
