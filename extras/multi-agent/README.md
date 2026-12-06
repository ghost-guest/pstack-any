# multi-agent（可选）

pstack-any 本体是 8 个 skill，默认一个 agent 干活。这里放的是**需要拆成多个 agent 并行时**才用的东西，从这里开始。

不装也不影响任何 skill 的使用。

## 什么时候才用

只有当任务满足这两条：

1. **能干净切开**：每个 worker 有自己的文件或模块，或者各自一份独立的验证。
2. **已经有可驱动的验证面**：能跑命令、看到输出。没有验证面的并行只是把返工放大 N 倍。

小改动、单文件、纯 UI 调整——不用。

## 四种模式

| 模式 | 形态 | 什么时候用 |
| --- | --- | --- |
| `swarm` | N 个 worker，各一片 | 可切分的并行覆盖 |
| `arena` | N 个候选，同一份 brief，交叉裁判 | 选错形状会毒化整个产物 |
| `interrogate` | N 个对抗者，只留能证明的发现 | 看起来对了，想让它被打穿 |
| `verify` | 一个独立验证者 | 说「完成」之前 |

## 用法

```bash
# 出 brief（先看计划，不启动任何 agent）
node extras/multi-agent/orchestrate.mjs \
  --mode swarm --task "把导出 p99 从 800ms 降到 200ms" \
  --n 3 --slices "管道追踪|正确性对照|回滚预案" \
  --harness alma --out /tmp/plan.json --md /tmp/plan.md

# 要并行竞标
node extras/multi-agent/orchestrate.mjs --mode arena --task "重写登录页" --n 3

# 要对抗评审
node extras/multi-agent/orchestrate.mjs --mode interrogate --task "..." --n 4

# 跑完之后，用证据门判一次
node extras/multi-agent/evidence-gate.mjs --plan /tmp/plan.json --evidence /tmp/runs.json
```

`--harness` 支持 claude / codex / pi / eta / alma / codebuddy / opencode / generic，只影响 brief 里写的工具名。

`--skill-root` 默认指向 `../../skills/pstack-any`；包被整体搬走后可以显式传。

## 每条 brief 长什么样

```
Read .../extras/multi-agent/worker.md before anything else.

GOAL: <任务>
YOUR SLICE: <这一片>
DO NOT TOUCH: 切片以外的任何文件
FINISH WHEN: <可判定的完成条件>
RETURN: PASS | ISSUES | BLOCKED + 命令、退出码、输出摘录、产物路径
```

`worker.md` 是每个子 agent 的开场规则：先复现、别自我汇报、端口先查、验证超过两分钟就判缺口、降级必须写进结论。

## 证据门

`evidence-gate.mjs` 读 plan 和一份 runs.json：

```json
{ "runs": [
  { "role": "w1", "command": "npm test", "exitCode": 0,
    "outputExcerpt": "42 passed", "artifactPath": "/tmp/junit.xml" }
] }
```

缺命令、缺退出码、缺输出摘录、缺产物路径、退出码非 0、或某个角色根本没跑——都判 `NOT VERIFIED`，退出码 1。

**缺一个角色是缺口，不是通过。**

## 规则

- 切片互不重叠，或者每个 worker 一个 worktree。共享写入在派活之前解决，不是之后。
- 一条消息里把所有 brief 发出去，各给一个输出路径。永远给文件路径，不要内联代码库。
- 每个 worker 的 diff 自己看一遍，检查自己再跑一遍。
- 没有子代理工具就顺序跑，证据标准不降，说明一次即可。
