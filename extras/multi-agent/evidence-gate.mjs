#!/usr/bin/env node
// Evidence gate. Checks a finished multi-agent run against its plan.
// Never trusts a summary: every role needs a command, an exit code,
// a real output excerpt, and an artifact path.
//
//   node scripts/evidence-gate.mjs --plan plan.json --evidence evidence.json
//
// evidence.json:
//   { "runs": [ { "role": "w1", "command": "npm test", "exitCode": 0,
//                 "outputExcerpt": "...", "artifactPath": "..." } ] }

import { readFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const flag = (n) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 ? argv[i + 1] : null;
};

const planPath = flag('plan');
const evidencePath = flag('evidence');
if (!planPath || !evidencePath) {
  console.error('usage: node scripts/evidence-gate.mjs --plan plan.json --evidence evidence.json');
  process.exit(1);
}

const plan = JSON.parse(readFileSync(planPath, 'utf8'));
const evidence = JSON.parse(readFileSync(evidencePath, 'utf8'));
const runs = evidence.runs || [];
const required = plan?.gate?.requiredEvidence || ['command', 'exitCode', 'outputExcerpt', 'artifactPath'];
const needed = plan.roles.map((r) => r.id);

const rows = [];
let failed = 0;

for (const role of needed) {
  const run = runs.find((r) => r.role === role);
  if (!run) {
    rows.push({ role, status: 'MISSING', why: 'no run recorded' });
    failed++;
    continue;
  }
  const missing = required.filter((k) => run[k] === undefined || run[k] === null || run[k] === '');
  const emptyOutput = typeof run.outputExcerpt === 'string' && run.outputExcerpt.trim().length < 12;
  let status = 'PASS';
  const why = [];
  if (missing.length) { status = 'FAIL'; why.push(`missing ${missing.join(', ')}`); }
  if (emptyOutput) { status = 'FAIL'; why.push('output excerpt too short to prove anything'); }
  if (run.exitCode !== 0) { status = 'FAIL'; why.push(`exit code ${run.exitCode}`); }
  if (status === 'FAIL') failed++;
  rows.push({ role, status, why: why.join('; ') || 'all required evidence present', command: run.command, exitCode: run.exitCode });
}

const extra = runs.filter((r) => !needed.includes(r.role)).map((r) => r.role);
const w = Math.max(...rows.map((r) => r.role.length), 4);
console.log('role'.padEnd(w) + '  status   detail');
console.log('-'.repeat(w + 40));
for (const r of rows) {
  console.log(r.role.padEnd(w) + '  ' + r.status.padEnd(8) + ' ' + r.why + (r.command ? `  [${r.command} → ${r.exitCode}]` : ''));
}
if (extra.length) console.log(`\nignored runs with no planned role: ${extra.join(', ')}`);
console.log(`\n${failed === 0 ? 'VERIFIED' : 'NOT VERIFIED'} — ${rows.length - failed}/${rows.length} roles have usable evidence`);
if (failed) console.log('A missing run is a gap, not a pass. Respawn the role or record the gap in the report.');
process.exit(failed === 0 ? 0 : 1);
