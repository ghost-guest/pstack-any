# pi 适配页

## 装在哪

`~/.pi/agent/skills/pstack-any`。pi 还兼容扫描 `~/.agents/skills`、项目 `.agents/skills`。启动时扫描，装完开新会话。

## 怎么触发

- 显式：`/skill:pstack-any <目标>`。
- 也可在提示词里点名 `pstack-any`。
- pi 支持 `disable-model-invocation: true`：设了以后只能走 `/skill:name`。本包共享文件没设，因此模型可能自动选中；description 已写 "Use only when the user names pstack-any"。
- 交互端可用 `/reload` 重载 skills，不必重启。

## 工具映射

| 中性动作 | pi |
| --- | --- |
| 起子代理 | `subagent({agent, task})`，来自 `pi-subagents` 包 |
| 问用户 | `ask_user_question`，来自 `rpiv-ask-user-question` 扩展 |
| todo | `todo`，来自 `rpiv-todo` 扩展 |
| 读 / 搜内容 / 搜文件名 / 跑命令 | `read` / `grep` / `find` / `bash` |
| 写 / 改 | `write` / `edit` |
| 只读子代理 | `subagent({tools:["read","grep","find","ls"]})`，brief 写 "do not edit" |
| 规则文件 | `AGENTS.md`，也读 `CLAUDE.md` |
| 定时循环 | 降级：`pi-subagents` 的 missions/schedules；或 `cron` |
| 隔离工作区 | `subagent({worktree:true})`，要求源 checkout 干净 |
| 模型 | 用户/项目 settings 的 model 配置；子代理可指定 |
| 会话记录 | `~/.pi/agent/sessions/**/*.jsonl` |

## 缺什么

- 没有 `glob` 工具，用 `find` 或 `bash` + `rg --files`。
- 没有内建 `/loop`；周期任务走 missions/schedules 或系统 `cron`。
- 子代理不是内建能力，取决于 `pi-subagents` 是否安装。没有就顺序执行，证据标准不降。

## 注意事项

- 本机已装 `pi-subagents`，工具名是 `subagent`，不是 `spawn_agent`。
- `subagent` 默认异步；需要同回合结果时才阻塞等待。
- 大量输出留在子代理报告里，主线程只收摘要。
- 非交互运行没有 `ask_user_question`，改成文字提问。

## 验证

```bash
ls -l ~/.pi/agent/skills/pstack-any
test -f ~/.pi/agent/skills/pstack-any/references/playbooks.md && echo ok
```

pi 会话里输入 `/skill:pstack-any`，确认路由表加载；必要时先 `/reload`。

## `how` 的只读回退

有 `subagent({ tools: ["read","grep","find","ls"] })` 就用它做只读探索；没有就主线程只读探索，先 `rg --files` 收窄范围，再按行读。不要为此编辑文件。

## 模型

| 项 | 实测值 |
| --- | --- |
| 模型目录 | `~/.pi/agent/models.json` 列出 8 个 provider，含 claude / gpt / deepseek / glm 四个族 |
| 目录里的 id | `anyrouter/claude-opus-4-8`、`anyrouter/claude-fable-5`、`anyrouter-codex/gpt-5.6-sol`、`token/gpt-5.5`、`zenai/gpt-5.4`、`aihub/gpt-5.6-terra`、`magpie/auto/deepseek-v4.1-flash`、`magpie/rn-magipe/auto/glm-5.3-flash` |
| 能否按调用选模型 | 未确认。`settings.json` 没有写死 model，按宿主默认处理 |
| 结论 | 目录有四个族，但“能选”没有实测；多模型评审前先用 `pstack panel` 核对，并把每席实际返回的 model id 记录下来 |
