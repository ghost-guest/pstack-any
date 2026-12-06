# Claude Code — pstack-any 真加载 + 路由粘性

- 日期：2026-12-06
- 宿主：`claude 2.1.318`
- 结论：**通过**。加载、两句路由、同会话重路由都有真机会话输出。

## 1. 启动命令

```bash
claude -p --output-format json "/pstack-any What is your mandate? Quote the exact three-rule sentence from your entry verbatim, then name the entry file you are following. Answer in at most 80 words; do not use tools."
```

同会话续跑（`SID=27e5ff72-941c-4994-a7df-4ed7cf6588a3`）：

```bash
claude -p --resume 27e5ff72-941c-4994-a7df-4ed7cf6588a3 --output-format json "pstack mode: 这个模块该放哪个包？只回答选中的 skill 名字和一句理由，不要执行。"
claude -p --resume 27e5ff72-941c-4994-a7df-4ed7cf6588a3 --output-format json "pstack mode: 修一下登录崩溃的 bug。只回答选中的 playbook 名字和一句理由，不要执行。"
claude -p --resume 27e5ff72-941c-4994-a7df-4ed7cf6588a3 --output-format json "这行话用专业词怎么说？只回答选中的名字或是否需要追问，不要执行。"
```

## 2. 会话落盘

- 位置：`~/.claude/projects/<cwd-slug>/*.jsonl`
- 实际文件：`$HOME/.claude/projects/<cwd-slug>/27e5ff72-941c-4994-a7df-4ed7cf6588a3.jsonl`（发布时已把本机绝对路径归一化）
- 规模：`517824 bytes / 89 lines`（`ls -l` + 逐行计数）
- 会话 id：`27e5ff72-941c-4994-a7df-4ed7cf6588a3`
- 原始输出：`raw/claude-1-mandate.json`、`raw/claude-2-how.json`、`raw/claude-3-bugfix.json`、`raw/claude-4-sticky.json`

## 3. 加载证据

提问：`/pstack-any What is your mandate? …`

回答原文（`raw/claude-1-mandate.json` 的 `result`）：

> **规则原文（逐字）：** "Three rules carry the value: go deep before going fast; prove it on the real artifact, never a compile or self-report; one verifiable unit at a time."
>
> **入口文件：** `$HOME/.claude/skills/pstack-any/SKILL.md`

- 入口串核对：该句在 `pstack-any/SKILL.md:10-11` 原文跨两行，空格拼接后与回答逐字一致。
- transcript 佐证：jsonl 第 5 行是 `<command-message>pstack-any</command-message>` / `<command-name>/pstack-any</command-name>`；第 6 行是 `isMeta` 的注入正文，5795 字符，含同一句。说明是斜杠命令把入口正文注入会话，不只是链了一个文件。

## 4. 路由证据

| # | 触发话 | 期望 | 实际回答（节选） | 结果 |
|---|---|---|---|---|
| 1 | `这个模块该放哪个包` | `how` | `**how**` + 理由 | 通过 |
| 2 | `修一下登录崩溃的 bug` | `bug-fix` | `**bug-fix**` + 理由 | 通过 |

两条都在同一 session 内续跑；期望值来自 `pstack route --test` 6/6 与 `pstack route --playbook --test` 8/8。

## 5. 路由粘性

- 上一轮：`bug-fix`
- 同一会话、不再点名 pstack，问：`这行话用专业词怎么说？只回答选中的名字或是否需要追问，不要执行。`
- 实际回答（`raw/claude-4-sticky.json` 的 `result`）：

> **reframe** — 且需追问：你没给出"这行话"具体是哪句，请贴原文。

- 结果：**通过**。没有沿用 `bug-fix`，落到 `reframe` 且追问原句。

## 6. 退出码与成本

| 命令 | 退出码 | `total_cost_usd` |
|---|---|---|
| mandate | 0 | 0.102836 |
| how | 0 | 0.236502 |
| bug-fix | 0 | 0.262391 |
| sticky | 0 | 0.287615 |
| 合计 | — | 0.889344 |

成本来自四份 raw JSON 的 `total_cost_usd`；四次 `num_turns` 均为 1。无失败重试。
