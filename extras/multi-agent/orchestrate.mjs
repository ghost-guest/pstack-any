#!/usr/bin/env node
// Multi-agent planner. Turns one task into a runnable brief set for any harness.
// It plans; the harness spawns. No dependencies.
//
//   node scripts/orchestrate.mjs --mode swarm --task "..." --n 4
//   node scripts/orchestrate.mjs --mode arena --task "..." --runners 3
//   node scripts/orchestrate.mjs --mode interrogate --task "..." --reviewers 4
//   node scripts/orchestrate.mjs --mode verify --task "..."
//   add --harness claude|codex|pi|eta|alma|codebuddy|opencode|generic
//   add --slices "a|b|c" --rubric "x|y" --done "checkable predicate"
//   add --out plan.json --md plan.md

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flag = (n, d = null) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 ? argv[i + 1] : d;
};
const has = (n) => argv.includes(`--${n}`);

const task = flag('task', '');
const mode = flag('mode', 'swarm');
const harness = flag('harness', 'generic');
const done = flag('done', 'The named check passes on the real artifact, with a command, an exit code, and an output excerpt on record.');
const slices = (flag('slices', '') || '').split('|').map((s) => s.trim()).filter(Boolean);
const explicitN = flag('n', flag('runners', flag('reviewers', null)));
// Slices are a promise about the work. Honour them over a guessed fan-out width.
const n = Number(explicitN ?? (slices.length || (mode === 'arena' ? 3 : 4)));
const rubric = (flag('rubric', '') || '').split('|').map((s) => s.trim()).filter(Boolean);

if (!task) {
  console.error('usage: node scripts/orchestrate.mjs --mode swarm|arena|interrogate|verify --task "..." [--n 4] [--slices "a|b|c"]');
  process.exit(1);
}

const HARNESS = {
  claude: { spawn: 'Agent', todo: 'TodoWrite', read: 'Read', shell: 'Bash', readonly: 'subagent_type: "Explore"', model: 'per-agent model + effort' },
  codex: { spawn: 'spawn_agent', todo: 'update_plan', read: 'exec_command + sed -n', shell: 'exec_command', readonly: 'read-only sandbox', model: 'model + reasoning_effort' },
  pi: { spawn: 'subagent({agent,task})', todo: 'todo', read: 'read', shell: 'bash', readonly: 'subagent({tools:[read,grep,find,ls]})', model: 'project settings' },
  eta: { spawn: 'Task', todo: 'TodoWrite', read: 'Read', shell: 'Bash', readonly: 'brief says "do not edit"', model: 'session model' },
  alma: { spawn: 'Task', todo: 'todo skill', read: 'Read', shell: 'Bash', readonly: 'brief says "do not edit"', model: 'session model' },
  codebuddy: { spawn: 'Task', todo: 'TodoWrite', read: 'Read', shell: 'Bash', readonly: 'no read-only worker; main thread', model: 'session model' },
  opencode: { spawn: 'task', todo: 'todowrite', read: 'read', shell: 'shell', readonly: 'explore agent', model: 'per-agent config' },
  generic: { spawn: 'your subagent tool', todo: 'your todo tool', read: 'your file reader', shell: 'your shell tool', readonly: 'brief says "do not edit"', model: 'your model setting' },
};
const h = HARNESS[harness] || HARNESS.generic;
// worker.md and the brief writer live together; the skill they point into may be
// installed elsewhere, so it is resolved separately (and overridable).
const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = flag('skill-root', join(HERE, '../../skills/pstack-any'));
const WORKER = `Read ${join(HERE, 'worker.md')} before anything else.`;

function brief(slice, extra = '') {
  return [
    WORKER, '',
    `GOAL: ${task}`,
    `YOUR SLICE: ${slice}`,
    'DO NOT TOUCH: anything outside your slice. If a shared file is unavoidable, say so and stop.',
    `FINISH WHEN: ${done}`,
    'RETURN: PASS | ISSUES | BLOCKED, then the exact command you ran, its exit code, the output excerpt, and the artifact path. A claim without a command is not a result.',
    extra,
  ].filter(Boolean).join('\n');
}

function gateBlock() {
  const cmds = (flag('commands', '') || '').split('|').filter(Boolean);
  return {
    requiredEvidence: ['command', 'exitCode', 'outputExcerpt', 'artifactPath'],
    commands: cmds.length ? cmds : ['<the project verify command>', '<a focused reproduction of the reported behaviour>'],
    rejectWhen: [
      'only a compile, log line, or self-report is offered',
      'the command in the report was not actually run by the person reporting it',
      'the exit code or output excerpt is missing',
      'the check measures a proxy instead of the named criterion',
    ],
    unrun: 'Unrun means not verified. Write "Skipped in <harness>: <step>." and continue.',
  };
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'task';

function buildSwarm() {
  const shape = flag('shape', slices.length ? 'partition' : 'race');
  return {
    mode: 'swarm', shape,
    selection: flag('select', shape === 'race' ? 'best-of' : 'rank-all'),
    spawnAllInOneMessage: true,
    roles: Array.from({ length: n }, (_, i) => {
      const slice = slices[i] || `slice ${i + 1} of ${n}: <replace with concrete files, module, or case set>`;
      return { id: `w${i + 1}`, kind: 'worker', slice, brief: brief(slice) };
    }),
    judge: null,
    gate: gateBlock(),
  };
}

function buildArena() {
  const criteria = rubric.length ? rubric : [
    'Solves the stated task on the real artifact',
    'Smallest change that does it; no speculative layers',
    'A reviewer can rerun the proof without asking a question',
    'Boundaries are clean enough to extend without breaking invariants',
  ];
  const arms = ['family-a', 'family-b', 'family-c', 'family-d'].slice(0, n);
  return {
    mode: 'arena', shape: 'race', selection: 'cross-judge then pick',
    rules: 'Same prompt, same rubric, separate output paths. Graft 1-2 parts from losers, never paste wholesale.',
    rubric: criteria,
    roles: arms.map((arm, i) => {
      const out = `/tmp/arena-${slug(task)}/candidate-${i + 1}/`;
      return {
        id: `candidate-${i + 1}`, kind: 'candidate', arm, outputPath: out,
        brief: brief(`Produce the artifact independently in ${out}. Use model family ${arm}.`,
          'RATIONALE: name the 2-3 alternatives you considered and what you rejected.'),
      };
    }),
    judge: {
      kind: 'cross-judge',
      rule: 'Never the same vendor as the parent. Score each candidate per rubric criterion by path label, then recommend a base.',
      rubric: criteria,
      prompt: `Score each candidate against: ${criteria.map((c, i) => `${i + 1}) ${c}`).join(' ')} Recommend one base. NAME a criterion when you rank, never a holistic feel. If two tie, prefer the cleaner boundary.`,
    },
    gate: gateBlock(),
  };
}

function buildInterrogate() {
  return {
    mode: 'interrogate', shape: 'race', selection: 'union of proven findings',
    intent: "Restate the change's intent in one sentence before attacking it. If the intent is unclear, ask.",
    roles: Array.from({ length: n }, (_, i) => ({
      id: `adversary-${i + 1}`, kind: 'adversary',
      brief: brief('Try to break this change. Keep repros in your own worktree.',
        'PROVE each finding with a run against the real code. Report title, exact command, printed output, and the output the intent requires. Drop style, naming, and speculative future risks. "No findings" is a valid result.'),
    })),
    judge: {
      kind: 'verifier',
      rule: 'Rerun every finding yourself. Keep it only if the output shows the failure AND the failure breaks the intent. Merge by root cause.',
      output: 'Intent / Findings (command, output, how it breaks intent, which adversaries found it) / Dropped counts per adversary.',
    },
    gate: gateBlock(),
  };
}

function buildVerify() {
  return {
    mode: 'verify', shape: 'single',
    roles: [{
      id: 'verifier', kind: 'verifier',
      brief: brief('Independently verify the finished change. Do not trust the report.',
        "Re-derive the claim from scratch. You may not reuse the author's commands. Capture the artifact yourself."),
    }],
    judge: null,
    gate: gateBlock(),
  };
}

const plan = {
  ...(mode === 'arena' ? buildArena() : mode === 'interrogate' ? buildInterrogate() : mode === 'verify' ? buildVerify() : buildSwarm()),
  plannedAt: new Date().toISOString(),
  task, donePredicate: done, harness, harnessTools: h, skillRoot: SKILL_ROOT,
};

function toMarkdown(p) {
  const L = [];
  L.push(`# ${p.mode} plan`, '');
  L.push(`**Task:** ${p.task}`, '');
  L.push(`**Done when:** ${p.donePredicate}`, '');
  L.push(`**Harness:** ${p.harness} — spawn with \`${p.harnessTools.spawn}\`, todo with \`${p.harnessTools.todo}\`, read with \`${p.harnessTools.read}\`.`, '');
  if (p.rubric) {
    L.push('## Rubric', '');
    p.rubric.forEach((c, i) => L.push(`${i + 1}. ${c}`));
    L.push('');
  }
  L.push('## Spawn', '');
  L.push(`Launch all ${p.roles.length} briefs in one message, in the background, each with its own output path.`, '');
  for (const r of p.roles) {
    L.push(`### ${r.id}${r.arm ? ` (${r.arm})` : ''}`, '');
    if (r.outputPath) L.push(`Output: \`${r.outputPath}\``, '');
    L.push('```text', r.brief, '```', '');
  }
  if (p.judge) {
    L.push('## Judge', '', p.judge.rule, '');
    if (p.judge.prompt) L.push('```text', p.judge.prompt, '```', '');
  }
  L.push('## Gate', '');
  L.push(`Required evidence: ${p.gate.requiredEvidence.join(', ')}`, '');
  L.push('Reject when:');
  p.gate.rejectWhen.forEach((r) => L.push(`- ${r}`));
  L.push('');
  L.push('Check a finished run with `node scripts/evidence-gate.mjs --plan <plan.json> --evidence <runs.json>`.', '');
  return L.join('\n');
}

const md = toMarkdown(plan);
if (flag('out')) writeFileSync(flag('out'), JSON.stringify(plan, null, 2) + '\n');
if (flag('md')) writeFileSync(flag('md'), md);
console.log(has('json') ? JSON.stringify(plan, null, 2) : md);
