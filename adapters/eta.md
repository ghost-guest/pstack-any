# eta / Alma 适配页

## 装在哪

`~/.agents/skills/pstack-any`。Alma 的扫描路径还包括 `~/.claude/skills`、`.agents/skills`、`.alma/skills`；同一个 skill 可能被多个目录看到，保留一份 canonical 链接即可。

## 怎么触发

- 提示词里点名：`use pstack-any: <目标>` 或 `pstack-any <目标>`。
- 不保证有 `/pstack-any` 斜杠命令；以点名为主。
- Alma 的 skill 加载器读 `name`、`description`、`license`、`allowed-tools`、`always-inject`、`metadata`；没有 `disable-model-invocation`。不要用 `always-inject: true`（那是强制注入，效果相反）。

## 工具映射

| 中性动作 | eta / Alma |
| --- | --- |
| 起子代理 | `Task` |
| 问用户 | `AskUserQuestion` |
| todo | `TodoWrite`，或 `todo` skill |
| 读 / 搜内容 / 搜文件名 / 跑命令 | `Read` / `Grep` / `Glob` / `Bash` |
| 只读子代理 | `Task` + brief 写 "do not edit" + 事后 `git status` |
| 规则文件 | `AGENTS.md`，或 `~/.config/alma/USER.md` |
| 定时循环 | 降级：`scheduler` skill，或 routine |
| 隔离工作区 | 降级：`Bash` + `git worktree add` |
| 模型 | 会话模型；没有 per-spawn 覆盖就用默认 |
| 会话记录 | `~/.eta/sessions/<id>/journal.jsonl`，或 `alma thread export` |

## 缺什么

- 没有 frontmatter 级 disable 开关，自动路由只能靠 description 约束。
- 没有 Cursor 的云 agent 与 Automations。跳过并写一行说明。
- 每个子代理必须显式限定文件范围；Alma 的 `Task` 不会自动只读。

## 注意事项

- 本 session 就是 eta 运行面；工具名以实际会话为准，缺哪个就按上表降级。
- 子代理输出可能落进主线程，brief 里要求返回摘要 + 证据路径，不要贴大文件。
- 不要把同一 skill 重复链进三个目录；重复描述会占上下文。

## 验证

```bash
ls -l ~/.agents/skills/pstack-any
test -f ~/.agents/skills/pstack-any/references/playbooks.md && echo ok
./bin/pstack status | grep '^agents'
```

新会话里点名 `pstack-any`，确认加载到路由表。

## `how` 的只读回退

用 `Task` 起只读子代理，brief 写“只读，不改文件”，结束后 `git status` 确认。没有子代理工具时，主线程只读探索并说明。

## 模型

| 项 | 实测值 |
| --- | --- |
| 可用 id | `~/.eta/config.json` 只有一个 provider `127.0.0.1-3425`，8 个 id：deepseek-v4.1-flash 的 6 个路由 + `rn-magipe/auto/glm-5.3-flash` + `rn-magipe/yunyuntun/deepseek-v4.1-flash-1017` |
| 族 | 只有 deepseek 和 glm 两族 |
| 能否按调用选模型 | 不能。会话启动时选，运行中走会话模型 |
| 结论 | eta 单独跑不出三族评审；需要 claude / gpt 席位时换宿主或明确写“2/3” |
