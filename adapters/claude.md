# Claude Code 适配页

## 装在哪

`~/.claude/skills/pstack-any`，指向 hub 根 `pstack-any/` 的符号链接。skill 在会话启动时扫描，装完必须开新会话。

## 怎么触发

- 显式：`/pstack-any <目标>`。
- 插件安装会给命令加前缀；hub 软链接不加，命令就是 `/pstack-any`。
- 共享 `SKILL.md` 没写 `disable-model-invocation`，所以模型理论上可自动选中。description 已写 "Use only when the user names pstack-any"，把它当软约束。

## 工具映射

| 中性动作 | Claude Code |
| --- | --- |
| 起子代理 | `Agent` |
| 问用户 | `AskUserQuestion` |
| todo | `TodoWrite` |
| 读 / 搜内容 / 搜文件名 / 跑命令 | `Read` / `Grep` / `Glob` / `Bash` |
| 只读子代理 | `subagent_type: "Explore"`，brief 再写 "do not edit files"，事后 `git status` |
| 规则文件 | `~/.claude/rules/*.md` 或项目 `CLAUDE.md` |
| 定时循环 | `/loop`（内建命令） |
| 隔离工作区 | `Agent` 的 `isolation: "worktree"`，brief 指定基线 commit |
| 模型 | `Agent` 的 `model`（`opus`/`sonnet`/`haiku`/`fable`）+ `effort` |
| 会话记录 | `~/.claude/projects/<slug>/*.jsonl` |

## 缺什么

- 没有 Cursor 的 Automations、Bugbot、云 agent。跳过对应步骤，写一行 `Skipped in Claude Code: <step>.` 继续。
- 没有内建 PR 工具，用 `gh pr create` 等 forge 命令，这不算跳过。

## 注意事项

- 想强制「只能点名触发」，只在**本地副本**加 `disable-model-invocation: true`；不要改 hub 共享副本，六家共用同一文件。
- `opencode` 会兼容扫描 `~/.claude/skills`，只装一份也可能在 opencode 出现，属于预期。
- 子代理默认后台运行，结束时通知；不要传 `run_in_background`。

## 验证

```bash
ls -l ~/.claude/skills/pstack-any
test -f ~/.claude/skills/pstack-any/references/playbooks.md && echo ok
```

新会话里输入 `/pstack-any`，确认能看到路由表。

## `how` 的只读回退

`how` 需要只读探索。用 `Agent` 并指定 `subagent_type: "Explore"`，brief 写“只读，不改任何文件”，结束后 `git status` 确认没有改动。没有 Agent 工具时，主线程只读探索，并在回复里写一行 `Skipped in Claude Code: read-only subagent.`。

## 模型

| 项 | 实测值 |
| --- | --- |
| 当前会话模型 | `auto/deepseek-v4.1-flash`（`~/.claude/settings.json`） |
| 能否按调用选模型 | 能。`Agent` 接受 `model`（`opus` / `sonnet` / `haiku`）+ `effort` |
| 这三个别名是否真的可用 | 未实测；别名不一定映射到本机网关的真实模型 |
| 选择方式 | 在 brief 里写明角色和理由，例如“评审席位用 `opus` + `high`” |

`pstack rules install claude` 会写 `~/.claude/rules/pstack-models.md`，把角色映射成 `opus xhigh` 这类值。别名不可用时退回会话模型并说明，不重试被拒的 slug。
