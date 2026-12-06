# CodeBuddy 适配页

## 状态：部分未验证

本机存在 `~/.codebuddy/skills`（已有 65 个链），但没有 `codebuddy` 可执行文件，也没有本地文档或加载器源码可读。因此「字段契约、子代理、触发语法」只能按最保守方式写，禁止把这里的推断当成已验证事实。

## 装在哪

`~/.codebuddy/skills/pstack-any`，指向本包 `skills/pstack-any/` 的符号链接。

## 怎么触发

- 提示词里点名：`use pstack-any: <目标>`。
- 是否有 `/pstack-any` 斜杠命令未验证；有就用，没有就点名。
- `disable-model-invocation` 的语义未验证；共享 `SKILL.md` 不写这个字段，按「可能自动选中」处理。

## 工具映射（保守方案）

| 中性动作 | CodeBuddy | 无该工具时 |
| --- | --- | --- |
| 起子代理 | `Task`（假定与 Claude 同形） | 降级：主线程顺序执行 |
| 问用户 | `AskUserQuestion`（假定） | 降级：普通文字提问 |
| todo | `TodoWrite`（假定） | 降级：回复里维护清单 |
| 读文件 | `Read` | 降级：`Bash` + `cat` / `sed -n` |
| 搜内容 | `Grep` | 降级：`Bash` + `rg` |
| 搜文件名 | `Glob` | 降级：`Bash` + `rg --files` |
| 跑命令 | `Bash` | 无替代 |
| 只读子代理 | 无确认 | 降级：主线程只读探查 |
| 规则文件 | `AGENTS.md` / `CLAUDE.md`（假定） | 以实际项目文件为准 |
| 定时循环 | 无确认 | 降级：`cron` |
| 隔离工作区 | 无确认 | 降级：`git worktree add` |
| 模型 | 会话模型 | 无 |

## 缺什么

- 子代理与只读子代理都未确认。默认顺序执行。
- 没有已验证的定时循环。
- 没有已验证的 frontmatter 扩展字段。

## 注意事项

- 先跑一次探测，把结果写进会话记录，再决定是否用 `Task`：

```bash
command -v codebuddy || echo "no codebuddy binary"
ls -l ~/.codebuddy/skills/pstack-any
```

- 若发现 CodeBuddy 只认裸 `SKILL.md`、不认 frontmatter 扩展，本包的 `name` + `description` 仍然可用。
- 不把「假定」写成「支持」。回复里用 `未验证` 标记。

## 验证

```bash
ls -l ~/.codebuddy/skills/pstack-any
test -f ~/.codebuddy/skills/pstack-any/references/playbooks.md && echo ok
```

能启动 CodeBuddy 后，在新会话点名 `pstack-any`，确认加载；同时记录它实际暴露的工具名。

## `how` 的只读回退

没有确认的只读子代理。`how` 一律在主线程只读探索，先列文件再按行读，并在回复里写一行 `Skipped in CodeBuddy: read-only subagent.`。不要为了探索而修改任何文件。

## 子代理能力：未实测

本机 `command -v codebuddy` 为空，无二进制、无本地文档，也没有子代理的实测记录。这里按“没有只读子代理”处理，属于保守假设，不是观测结论。若你在 CodeBuddy 里看到 `Task` 或等价工具，按 `Task` + “只读，不改文件” + `git status` 复核后再改这一节。

## 模型

| 项 | 实测值 |
| --- | --- |
| 可用 id | 未实测，没有可读的配置或目录 |
| 能否按调用选模型 | 未实测 |
| 结论 | 不要声称 CodeBuddy 支持多模型评审；先实测再写 |
