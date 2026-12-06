# opencode 适配页

## 装在哪

本机在 `~/.config/opencode/skill/pstack-any`，已用 `opencode debug skill` 验证它能发现这个目录。官方 V2 文档写 `~/.config/opencode/skills`（复数），并兼容扫描 `~/.claude/skills`、`~/.agents/skills`。升级 opencode 后如果旧目录失效，把链接换到 `skills` 复数目录。

## 怎么触发

- 让 agent 使用 skill 工具加载 ID `pstack-any`；skill ID 由目录路径决定，frontmatter 的 `name` 只是显示名。
- 提示词点名 `pstack-any` 也可。
- opencode 支持 `disable-model-invocation: true`，等价于 `metadata.opencode/autoinvoke: false`：只把 skill 移出模型可选列表，按 ID 仍可加载。两者同时存在时 `opencode/autoinvoke` 优先。
- 改 skill 后必须退出重启 opencode；配置与 skill 不热重载。

## 工具映射

| 中性动作 | opencode |
| --- | --- |
| 起子代理 | `task` |
| 问用户 | `question` |
| todo | `todowrite`；没有就回复里维护 |
| 读 / 搜内容 / 搜文件名 / 跑命令 | `read` / `grep` / `glob` / `shell` |
| 写 / 改 | `write` / `edit` / `patch` |
| 只读子代理 | `task` 指定 explore agent；没有就 brief 写 "do not edit" + `git status` |
| 规则文件 | `AGENTS.md` |
| 定时循环 | 降级：`cron` + `opencode run '<prompt>'` |
| 隔离工作区 | 内建 worktrees 工具；没有就 `git worktree` |
| 模型 | 每个 agent 的 config |
| 会话记录 | `opencode export <sessionID>` |

## 缺什么

- 没有 `/loop` 等价命令，周期任务用系统 `cron`。
- 没有 Cursor 的云 agent / Automations。
- 本机目录名是 `skill` 单数，官方文档是 `skills` 复数；以 `opencode debug skill` 的实际输出为准。

## 注意事项

- skill 按 ID 取，目录名必须保持 `pstack-any`，不要改。
- `license`、`compatibility` 会被接受但不解释；要隐藏自动调用用 `metadata.opencode/autoinvoke: false`。
- POSIX 命令优先，不要假设 GNU 专有参数。

## 验证

```bash
opencode debug skill | grep -c 'pstack-any'
test -f ~/.config/opencode/skill/pstack-any/references/playbooks.md && echo ok
```

第一条期望 ≥1。改完 skill 退出并重启 opencode，再让 agent 加载 `pstack-any`。

## `how` 的只读回退

有 `task` 且能指定 explore agent 时，用它做只读探索；否则主线程只读探索。两种方式都不许改文件，结束后 `git status` 确认。

## 模型

| 项 | 实测值 |
| --- | --- |
| 配置里的模型 | `magpie/auto/deepseek-v4.1-flash`（`~/.config/opencode/opencode.json`），但 `opencode models` 不列这个 id；直接跑会报 `ProviderModelNotFoundError` |
| 能否按调用选模型 | 能。`opencode run -m <provider/model>` 实测可用 |
| 实测可用的 id | `opencode/deepseek-v4.1-flash-free`（2026-12-06 跑通，skill 成功加载） |
| 目录里有但未跑通 | `anthropic/claude-haiku-4-5` 在目录里，但 90 秒无输出后中止；不要当作可用席位 |
| 结论 | opencode 目前只证了 deepseek 一族；要换族必须先换一个能应答的 provider，再跑一次留输出 |
