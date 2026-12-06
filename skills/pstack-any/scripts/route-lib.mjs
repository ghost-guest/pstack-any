// Playbook router. Import it, or run `node scripts/route.mjs "<task>"`.

export const PLAYBOOKS = [
  { id: 'bug-fix', kw: ['bug', 'broken', 'crash', 'fails', 'failing', 'regression', 'repro', 'wrong behaviour', 'wrong behavior', '报错', '坏了', '崩溃', '修复', '复现', '异常'] },
  { id: 'perf-issue', kw: ['slow', 'slower', 'latency', 'throughput', 'p99', 'memory leak', 'performance', 'timeout', '超时', '卡', '慢', '延迟', '性能'] },
  { id: 'hillclimb', kw: ['improve metric', 'hillclimb', 'before/after', 'keep improving', 'sustained', 'benchmark loop', '提升指标', '持续优化'] },
  { id: 'runtime-forensics', kw: ['live process', 'spindump', 'hangs', 'idle cpu', 'attached', '运行时诊断', '卡住', '进程'] },
  { id: 'trace-forensics', kw: ['cpuprofile', 'trace file', 'heapsnapshot', 'profile artifact', '火焰图', '采样文件'] },
  { id: 'feature', kw: ['add ', 'build ', 'implement', 'new feature', 'support for', 'create a', '做一个', '新增', '实现', '开发', '支持'] },
  { id: 'refactoring', kw: ['refactor', 'restructure', 'rename', 'extract', 'behaviour must not change', 'behavior must not change', '重构', '整理代码'] },
  { id: 'prototype', kw: ['prototype', 'sketch', 'throwaway', 'try a few options', 'spike', '原型', '试几个方案'] },
  { id: 'visual-parity', kw: ['pixel', 'visual parity', 'pixel-exact', 'match the design', '像素', '还原设计'] },
  { id: 'authoring-a-skill', kw: ['skill.md', 'write a skill', 'new skill', 'edit the skill', '技能', '写一个 skill'] },
  { id: 'eval', kw: ['eval', 'compare models', 'compare prompts', 'benchmark two', 'bakeoff', '评测', '对比模型'] },
  { id: 'babysit', kw: ['pr', 'pull request', 'ci', 'review comments', 'merge-ready', 'merge ready', '过 ci', '看 pr'] },
  { id: 'shipping', kw: ['land the stack', 'ship it', 'merge the stack', 'go green', '合入', '上线栈'] },
  { id: 'autonomous-run', kw: ['until done', 'run overnight', 'autonomous', 'do not stop', "don't stop", 'keep going', '自己跑完', '通宵', '别停'] },
  { id: 'autopilot-full', kw: ['queue of prs', 'many prs', 'autopilot', 'batch of prs', '批量 pr'] },
  { id: 'autopilot-stack', kw: ['stack of prs', 'stop at verified', 'verified prs', 'pr 栈'] },
  { id: 'session-pickup', kw: ['resume', 'pick up where', 'another session', 'handoff', '接着做', '续上'] },
  { id: 'pause-safely', kw: ['pause', 'stop here', 'wrap up now', '暂停', '先停'] },
  { id: 'multi-phase-plan', kw: ['plan', 'roadmap', 'phases', 'spec out', '计划', '规划', '方案'] },
  { id: 'opening-a-pr', kw: ['open a pr', 'raise a pr', 'submit a patch', '提 pr', '开 pr'] },
  { id: 'worktree-cleanup', kw: ['worktree', 'disk full', 'stale branch', 'cleanup caches', '清磁盘', '清理工作树'] },
  { id: 'investigation', kw: ['how does', 'why is', 'why was', 'understand', 'explain', 'read-only', 'investigate', '怎么工作', '为什么', '搞清', '看一下'] },
];

const READ_ONLY = /(read[- ]only|just (look|check|tell me)|do not (change|edit|write)|不要改|只读|别动代码|只看)/i;

// Short latin keywords need a word boundary, or "pr" matches "prototype" and
// "ci" matches "decision". CJK has no boundaries, so it stays a substring test.
const matches = (text, kw) =>
  /^[a-z]{1,3}$/.test(kw) ? new RegExp(`(^|[^a-z])${kw}([^a-z]|$)`).test(text) : text.includes(kw);

export function route(task) {
  const text = task.toLowerCase().replace(/\s+/g, ' ');
  const scored = PLAYBOOKS.map((p, order) => {
    let score = 0;
    const hits = [];
    for (const kw of p.kw) {
      if (matches(text, kw.toLowerCase())) {
        score += kw.includes(' ') ? 3 : 2;
        hits.push(kw);
      }
    }
    return { ...p, score, hits, order };
  });
  scored.sort((a, b) => b.score - a.score || a.order - b.order);
  let best = scored[0];

  if (READ_ONLY.test(task) && ['feature', 'refactoring', 'shipping', 'autopilot-full'].includes(best.id)) {
    best = scored.find((p) => p.id === 'investigation');
  }
  if (best.score === 0) return { playbook: 'figure-it-out', confidence: 'low', reason: 'no playbook matched; design one' };

  const runnerUp = scored.find((p) => p.id !== best.id && p.score > 0);
  let margin = best.score - (runnerUp ? runnerUp.score : 0);

  // A build request can carry a diagnostic-sounding word ("要有性能数字") and
  // land on perf-issue. When the hit is weak and the task says build, it builds.
  const CREATION = /(做|建|写|生成|搭|写一个|add |build |create |implement |make )/i;
  const DIAGNOSTIC = ['perf-issue', 'bug-fix', 'runtime-forensics', 'trace-forensics'];
  if (margin <= 1 && CREATION.test(task) && DIAGNOSTIC.includes(best.id)) {
    const feature = scored.find((p) => p.id === 'feature');
    if (feature) {
      best = { ...feature, hits: [...feature.hits, '(build verb beats a weak diagnostic hit)'] };
      margin = 3;
    }
  }
  return {
    playbook: best.id,
    confidence: margin >= 3 ? 'high' : margin >= 1 ? 'medium' : 'low',
    reason: `matched ${best.hits.join(', ')}`,
    runnerUp: runnerUp ? { playbook: runnerUp.id, score: runnerUp.score } : null,
  };
}
