# repro-726：原则文件到底有没有被读

## 被检验的主张
`cursor/plugins#726`（boom-bang，2026-10-19）：审计 4 个 Claude Code 会话、18 次 `poteto-mode`，
读 `principle-*/SKILL.md` **0** 次、读 playbook **0** 次，其中一个会话照样引用原则。
来源：`research/sources.tsv:21`。

## 方法（同机、同模型、同一个一行 bug，只改投递方式）
本机 atime 不可用：`cat` 一个 SKILL.md 前后 `stat -f %Sa` 完全相同，所以改用会话 transcript 计数。

```bash
# Arm A：把入口当文件读（docs/harness/claude-code.md 规定的 Claude Code 走法）
claude -p "Read $UPSTREAM_HUB/poteto-mode/SKILL.md in full and follow it exactly …"
# $UPSTREAM_HUB = 本机安装的上游 pstack hub；发布时已归一化
# Arm B：原生斜杠投递（#726 审计的那种）
claude -p "/poteto-mode m.js 的 page() 有 off-by-one，第 1 页显示的是第 0 页的行。修掉并给真实运行证据。"

# 计数（唯一的证据来源）
python3 -c 'import json,sys;[print((b.get("input") or {}).get("file_path")) for l in open(sys.argv[1]) for c in [((json.loads(l).get("message") or {}).get("content"))] if isinstance(c,list) for b in c if b.get("type")=="tool_use" and b.get("name")=="Read"]' \
  ~/.claude/projects/-private-tmp-r726-repo*/<session>.jsonl
```

## 结果

| Arm | 投递方式 | 时长 | 成本 | Read 次数 | 原则叶子被读 | playbook 被读 | 回复引用原则 | 引用但没读 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 显式「Read 并遵循」 | 221s | $1.38 | 14 | **9** | 1 | 8 | 0 |
| B | 原生 `/poteto-mode` | 79s | $0.56 | 2 | **0** | 1 | 2 | **2** |

Arm A 读到的路径（节选）：`poteto-mode/SKILL.md`、`poteto-mode/worker.md`、`poteto-mode/playbooks/bug-fix.md`、
`principle-{laziness-protocol, prove-it-works, fix-root-causes, attack-the-premise, foundational-thinking,
test-behavior-not-implementation, sequence-verifiable-units, minimize-reader-load, never-block-on-the-human}/SKILL.md`、`unslop/SKILL.md`。

Arm B 的全部 Read 只有两条：`repoB/m.js` 和 `poteto-mode/playbooks/bug-fix.md`。它引用的
`Prove It Works`、`Fix Root Causes` 两个叶子文件都没读，而 `poteto-mode/SKILL.md` **本身也没被 Read**，
说明斜杠投递时正文是宿主注入的，不产生工具调用。

## 结论
- **复现**：原生斜杠投递下，2 条被引用的原则，0 个叶子被读。#726 的说法在本机成立。
- **不复现**：把入口改成交给模型「Read 这个文件并遵循」时，9 个叶子全部被读，8 条引用全部有读作背书。
- 差别不在模型，在投递。注入的正文里「读叶子」只是一句要求，没有任何触发机制；一次显式 Read 才有机。

## 给入口的一条硬规则（交接 #4 写进 SKILL.md）
> 引用任何原则之前，必须先发生一次对该原则 `SKILL.md` 的 Read 调用；没有这次调用，不许写它的名字，改为直接描述这次做了什么。

## 边界
每臂 n=1，单模型（`auto/deepseek-v4.1-flash` 经本机 magpie），claude 2.1.318 headless `-p`，单任务类型。
A 的 28 轮、1 个子代理造成成本 2.5 倍差异，这是设计差异不是投递差异，不能当作「读文件更贵」的证据。
交互式会话未测；pi / codex / opencode 未测，同样的数法可复用。
