# opencode — pstack-any 真加载 + 路由粘性

- 日期：2026-12-06
- 宿主：`opencode 1.19.6`
- 结论：**通过**。`skill` 工具实际加载入口，两句路由与同会话重路由都有真机会话输出。

## 1. 启动命令

```bash
opencode run --format json --auto 'use pstack-any: What is your mandate? Quote the exact three-rule sentence from your entry verbatim, then name the entry file you are following. Answer in at most 80 words.'
```

同会话续跑（`session=ses_db5df9946ffe19Ve9JuC1VIceV`）：

```bash
opencode run --format json --auto --session ses_db5df9946ffe19Ve9JuC1VIceV 'use pstack-any: 这个模块该放哪个包？只回答选中的 skill 名字和一句理由，不要执行。'
opencode run --format json --auto --session ses_db5df9946ffe19Ve9JuC1VIceV 'use pstack-any: 修一下登录崩溃的 bug。不要读取文件、不要写总结，直接只回一个 playbook 名字加一句理由。'
opencode run --format json --auto --session ses_db5df9946ffe19Ve9JuC1VIceV '这行话用专业词怎么说？只回答选中的名字或是否需要追问，不要执行。'
```

## 2. 会话落盘

- 位置：`~/.local/share/opencode/opencode.db`（SQLite；`session` / `message` / `part` 表）
- 实际会话：`ses_db5df9946ffe19Ve9JuC1VIceV`
- DB 计数：`session` 1 行、`message` 57 行、`part` 130 行（`sqlite3` 查询）
- 可读导出：`raw/opencode-session-export.json`，218069 bytes（`opencode export ses_db5df9946ffe19Ve9JuC1VIceV`）
- 原始 JSONL：`raw/opencode-1-mandate.jsonl`、`raw/opencode-2-how.jsonl`、`raw/opencode-3b-bugfix.jsonl`、`raw/opencode-4-sticky.jsonl`

## 3. 加载证据

提问：`use pstack-any: What is your mandate? …`

实际发生的工具调用（`raw/opencode-1-mandate.jsonl`）：

- `skill` 工具，`input={"name":"pstack-any"}`，状态 `completed`。
- `skill` 输出开头：`## Skill: pstack-any` / `**Base directory**: $HOME/.claude/skills/pstack-any`。
- 随后 `read` 工具读取 `$HOME/.claude/skills/pstack-any/SKILL.md`。

回答原文（同文件的第 6 条 `text`；后面是插件自动续跑产生的重复消息）：

> Mandate: verification-first engineering — route a non-trivial bug fix, feature, refactor, perf, review, or autonomous run to one playbook, then finish with real evidence.
>
> Verbatim from `$HOME/.claude/skills/pstack-any/SKILL.md` (lines 10–11): "Three rules carry the value: go deep before going fast; prove it on the real artifact, never a compile or self-report; one verifiable unit at a time."

- `opencode debug skill | grep -c 'pstack-any'` = 4，说明发现列表中确实有它。
- 实际加载路径是 `~/.claude/skills/pstack-any`（opencode 兼容扫描的共享软链），不是 `~/.config/opencode/skill/pstack-any`；`skill` 工具的 base directory 已直接给出该路径。

## 4. 路由证据

| # | 触发话 | 期望 | 实际回答（节选） | 结果 |
|---|---|---|---|---|
| 1 | `这个模块该放哪个包` | `how` | `` `how` —— 它的职责明确覆盖 placement / ownership / layering 问题… `` | 通过 |
| 2 | `修一下登录崩溃的 bug` | `bug-fix` | `` `bug-fix` —— 登录崩溃属于「broken behaviour, cause unknown」… `` | 通过 |

两条都在同一 `ses_db5df9946ffe19Ve9JuC1VIceV` 内续跑；期望值来自 `pstack route --test` 6/6 与 `pstack route --playbook --test` 8/8。

## 5. 路由粘性

- 上一轮：`bug-fix`
- 同一会话、不再点名 pstack，问：`这行话用专业词怎么说？只回答选中的名字或是否需要追问，不要执行。`
- 实际回答（`raw/opencode-4-sticky.jsonl`）：

> `reframe` —— SKILL.md 的对照表里，「What are the professional words for this」这一条正对应它。
>
> 另需确认：你说的「这行话」具体指哪一句？请把那句内容贴给我。

- 结果：**通过**。没有沿用 `bug-fix`，落到 `reframe` 且追问原句。

## 6. 宿主行为与退出码

opencode 1.19.6 在本机带 `oh-my-openagent` 插件时，回答后会自动续跑，并反复输出 `Continue if you have next steps…`。因此部分命令在首条回答落盘后用 SIGINT 结束，不是路由失败。

| 命令 | 退出码 | 说明 |
|---|---|---|
| mandate | 130 | 首条回答落盘后手动 SIGINT（`opencode-1-mandate.jsonl`） |
| how | 40s 上限后 SIGINT | 回答已落盘（`opencode-2-how.jsonl`） |
| bug-fix 第一次 | 40s 上限后 SIGINT | 只产出上下文摘要，未给名字（`opencode-3-bugfix.jsonl`） |
| bug-fix 重问 | 0 | 禁止总结后给出 `bug-fix`（`opencode-3b-bugfix.jsonl`） |
| sticky | 0 | 给出 `reframe` + 追问（`opencode-4-sticky.jsonl`） |
| `--pure` 试跑 | 1 | `Unexpected server error`（`err_79e06971` / `err_287c4918`），0 模型调用；未采用 |

成本（`part.cost` 求和）：`0.050486 + 0.036195 + 0.033788 + 0.038212 + 0.035713 = 0.194394` USD，含第一次未给出名字的 bug-fix 轮；`--pure` 为 0。
