# eta / Alma — 未实测

- 日期：2026-12-06
- 结论：**未实测**。eta 只有 GUI 入口，起第二个 eta 会话需要接管当前 executor 所在的 GUI 进程，本次未做。

## 1. 启动命令

无。`command -v eta` 为空；`/Applications/Eta.app/Contents/MacOS/Eta --help` 6 秒超时且 stdout 为空，说明它是 GUI 进程，不是可复制的 headless CLI。

## 2. 会话落盘

- 已知位置：`~/.eta/sessions/<id>/journal.jsonl`
- 实际测试会话：**无**。
- 当前 executor 会话（不是测试证据）：`$HOME/.eta/sessions/<this-executor-session>/journal.jsonl`（发布时已归一化）。它的 `meta.json` 标题是 `#6 六家真加载 + 路由粘性实测（transcript 计数法） · Executor`，不是 pstack-any 加载测试。

## 3. 加载证据

**未实测。** 原因：没有可启动的 eta CLI；唯一入口是 `/Applications/Eta.app`，当前 executor 会话就跑在这个 GUI 里，起第二个会话会争用同一个 GUI 进程。

没有用 `[ -e ~/.agents/skills/pstack-any ]` 或软链存在冒充加载。

## 4. 路由证据

**未实测。** 原因同 3：没有独立 eta 会话可问「这个模块该放哪个包」和「修一下登录崩溃的 bug」。

## 5. 路由粘性

**未实测。** 原因同 3：没有同一 eta 会话可先跑 `bug-fix` 再问「这行话用专业词怎么说」。

## 6. 边界

- `~/.agents/skills/pstack-any` 指向本包 `skills/pstack-any/`，链接本身存在；但本报告不把它当加载证据。
- 未安装任何新东西，未改 eta 配置。
