# Codex 适配页

## 装在哪

`~/.codex/skills/pstack-any`，或 `$CODEX_HOME/skills/pstack-any`。skill 启动时扫描，装完开新会话。

## 怎么触发

- 显式：提示词里写 `$pstack-any <目标>`，或 `use pstack-any: <目标>`。
- Codex 默认允许模型自动选 skill。要改成只能显式调用，在该 skill 目录放 `agents/openai.yaml`：

```yaml
policy:
  allow_implicit_invocation: false
```

## 关键约束：frontmatter 只认五个键

Codex 的校验器只接受 `name`、`description`、`license`、`allowed-tools`、`metadata`。出现其它键（例如 `disable-model-invocation`）会把整份 `SKILL.md` 判为 invalid，skill 直接不加载。本包共享文件只写 `name` + `description`，因此可直接链接。

## 工具映射

| 中性动作 | Codex |
| --- | --- |
| 起子代理 | `spawn_agent`；配套 `wait_agent`、`send_input` |
| 问用户 | 普通文字提问；交互端可能渲染成输入请求，不要依赖 |
| todo | `update_plan` |
| 读文件 | 降级：`exec_command` + `sed -n` / `cat` |
| 搜内容 | 降级：`exec_command` + `rg` |
| 搜文件名 | 降级：`exec_command` + `rg --files -g '<pat>'` |
| 跑命令 | `exec_command`（别名 `shell_command`） |
| 只读子代理 | `spawn_agent` + read-only sandbox，brief 写 "do not edit" |
| 规则文件 | `AGENTS.md`，全局在 `~/.codex/AGENTS.md` |
| 定时循环 | 降级：`launchd`/`cron` 定时跑 `codex exec '<prompt>'` |
| 隔离工作区 | 降级：`git worktree add`，在该目录跑 `codex exec` |
| 模型 | `spawn_agent` 的 `model` + `reasoning_effort`；被拒的 slug 不要重试 |
| 会话记录 | `~/.codex/sessions/**/rollout-*.jsonl` |

## 缺什么

- 没有 `/loop`。
- 没有 frontmatter 级 disable 开关。
- `Read` / `Grep` / `Glob` 不是独立工具，一律走 shell。
- Codex Cloud 与 Cursor 的 `environment: "cloud"` 不等价；本地 worktree 是标准替代。

## 注意事项

- 子代理 brief 必须写文件边界与完成判据；Codex 会执行 brief 里的命令。
- 输出大时在主线程只留摘要，原始日志留在子代理或文件里。
- 不要给 `spawn_agent` 传被 schema 拒绝的字段，失败一次就降级到会话模型并说明。

## 验证

```bash
ls -l ~/.codex/skills/pstack-any
test -f ~/.codex/skills/pstack-any/references/playbooks.md && echo ok
codex doctor | grep -i 'startup warning skills'
```

`startup warning skills` 应为 0。新会话输入 `$pstack-any` 验证。

## `how` 的只读回退

`how` 需要只读探索。用 `spawn_agent` + read-only sandbox，brief 第一行写“只读；不要编辑任何文件”，结束后 `git status` 确认。没有 `spawn_agent` 时，主线程用 `exec_command` + `rg`/`sed` 只读探索，并在回复里说明。

## 模型

| 项 | 实测值 |
| --- | --- |
| 当前会话模型 | `auto/deepseek-v4.1-flash`，`model_reasoning_effort = "max"`（`~/.codex/config.toml`） |
| 能否按调用选模型 | 能。`spawn_agent` 接受 `model` + `reasoning_effort` |
| 本机可用的 id | 本会话 `spawn_agent` schema 列出：`auto/deepseek-v4.1-flash`、`auto/deepseek-v4.1-flash-1017`、`opencode-go/deepseek-v4.1-flash`、`hub-linuxdo/deepseek-v4.1-flash`、`rn-magipe/auto/deepseek-v4.1-flash`、`rn-magipe/auto/glm-5.3-flash`、`rn-magipe/yunyuntun/deepseek-v4.1-flash`、`rn-magipe/yunyuntun/deepseek-v4.1-flash-1017`；两族（deepseek / glm） |
| 选择方式 | 只在 brief 里指定；被 schema 拒绝的 slug 不重试，退回会话模型并说明 |
