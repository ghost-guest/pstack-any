# Alma 适配页

通用工具映射见 `eta.md`（Alma 与 eta 同源）。这里只写 Alma 特有的部分。

## 装在哪

```bash
~/.config/alma/skills/pstack-any      # Alma 原生扫描路径，优先
~/.agents/skills/pstack-any           # 跨 agent 共享路径，同样被扫描
```

一条命令建链接：

```bash
ln -s /path/to/pstack-any ~/.config/alma/skills/pstack-any
./bin/pstack sync                     # 或让包自己修复链接
```

装完开新会话，Alma 只在启动时扫描 skill。

## 怎么触发

- 点名：`use pstack-any: <目标>`、`pstack-any <目标>`、`pstack mode`。
- description 里已写明「只在点名或 pstack mode 时使用」，降低误触发。

## Alma 特有映射

| 中性动作 | Alma |
| --- | --- |
| 起子代理 | `Task`（可传 `agent_id`：developer / researcher / designer / operator） |
| 并行多个子代理 | 一条消息里多个 `Task` 调用，前台并发 |
| todo | `todo` skill，或 `TodoWrite` |
| 只读子代理 | `Task` + brief 写 "do not edit" + 事后 `git status` |
| 隔离工作区 | `Bash` + `git worktree add` |
| 定时循环 | `scheduler` skill |
| 会话记录 | `alma thread messages <id>` / `alma thread search "<q>"` |
| 模型 | 会话模型；`Task` 可传 `model` |

## 注意

- Alma 的 `Task` 没有 `environment: "cloud"`。要隔离就在 brief 里指定 `git worktree` 路径。
- 不要把 `disable-model-invocation` 写进 frontmatter：Alma 的解析器不认，会当未知键忽略。
- Alma 的 workspace 有快照回滚。大量写文件前先确认目录没被别的会话接管，否则写到一半会被还原。
