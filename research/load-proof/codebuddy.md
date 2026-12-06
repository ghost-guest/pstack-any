# CodeBuddy — 未实测

- 日期：2026-12-06
- 结论：**未实测**。本机没有 `codebuddy` 二进制，也没有可启动的 CodeBuddy app。

## 1. 启动命令

无。`command -v codebuddy` 为空；`ls /Applications | grep -i -E 'buddy|code'` 只有 Codex、VS Code Insiders、Xcode；`mdfind -name CodeBuddy` 只命中其它应用里的文档/图标，没有可执行 app。

## 2. 会话落盘

- 未找到可读的 CodeBuddy 会话/transcript 落盘路径。
- `~/.codebuddy/skills/pstack-any` 只是指向 hub 根的符号链接；按任务约定，链接存在不算加载。

## 3. 加载证据

**未实测。** 原因：没有可启动的 CodeBuddy 二进制或 GUI，无法产生带 mandate 串的回答。

## 4. 路由证据

**未实测。** 原因同 3：无法发「这个模块该放哪个包」和「修一下登录崩溃的 bug」两句触发话。

## 5. 路由粘性

**未实测。** 原因同 3：无法建立同一 CodeBuddy 会话并接着问无关任务。

## 6. 边界

- 没有用 `[ -e ]`、`ls -l` 或软链存在冒充加载。
- 未安装 CodeBuddy，未改 `~/.codebuddy` 配置。
