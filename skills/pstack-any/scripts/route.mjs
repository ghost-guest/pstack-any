#!/usr/bin/env node
// CLI around route-lib.mjs. `--test` runs the routing cases.

import { route } from './route-lib.mjs';

const CASES = [
  ['fix the crash when retry lands mid-run, repro first', 'bug-fix'],
  ['the settings page is slow, p99 is 3s', 'perf-issue'],
  ['add a dark mode toggle to settings', 'feature'],
  ['refactor the auth module, behaviour must not change', 'refactoring'],
  ['explain how does the scheduler work, read-only', 'investigation'],
  ['why was y built this way', 'investigation'],
  ['write a skill for release notes', 'authoring-a-skill'],
  ['run overnight until done, do not stop', 'autonomous-run'],
  ['compare models on this prompt, bakeoff', 'eval'],
  ['prototype three layouts for the dashboard', 'prototype'],
  ['批量 pr 过 ci 后合入', 'babysit'],
  ['重构这个模块', 'refactoring'],
  ['这个接口报错 500，先复现', 'bug-fix'],
  ['登录超时从 30s 降到 10s', 'perf-issue'],
  ['preview the prototype before deciding', 'prototype'],
  ['clear the review comments on this pr', 'babysit'],
  ['用 three.js 做一个旋转立方体展示，要有性能数字', 'feature'],
  ['fix the slow export path', 'perf-issue'],
];

const args = process.argv.slice(2);
if (args[0] === '--test') {
  let failed = 0;
  for (const [task, want] of CASES) {
    const got = route(task).playbook;
    const ok = got === want;
    if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${want.padEnd(20)} <- ${task}${ok ? '' : ` (got ${got})`}`);
  }
  console.log(`\n${CASES.length - failed}/${CASES.length} passed`);
  process.exit(failed ? 1 : 0);
}

const task = args.join(' ').trim();
if (!task) {
  console.log('usage: node scripts/route.mjs "<task>"   |   --test');
  process.exit(1);
}
const r = route(task);
console.log(JSON.stringify(r, null, 2));
console.log(`\nPlaybook: ${r.playbook}  (${r.confidence} confidence)`);
console.log(`Read references/playbooks.md#${r.playbook} and copy its steps into the todo list before the first tool call.`);
