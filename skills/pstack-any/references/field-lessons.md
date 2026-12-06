# 实战教训：跑一次真的任务，暴露了什么

这份文件只记一件事：**实际跑过的任务里，规则没兜住的地方。**
每条都要有现象、证据、结构性修复（改了哪个文件、加了什么检查）。
只写「下次注意」不算修复。

---

## L01. 路由把「构建请求」判成「性能排查」

**现象**：任务「用 three.js 做一个能转的立方体展示页，要有光照和性能数字」被路由到 `perf-issue`（low confidence）。
实际是 `feature`：从零造一个页面。

**原因**：「性能」这个词命中权重 2，而「做一个」的中文分词匹配没覆盖到；`做` 单字太短没进关键词表，`做一个` 只命中一次，打平后按表顺序输了。

**修复（结构）**：

- `scripts/route-lib.mjs`：加一条规则——当领先幅度 ≤1，且任务含构建动词（做/建/写/生成/搭/add/build/create/implement/make），而当前最佳是诊断类（perf-issue / bug-fix / runtime-forensics / trace-forensics）时，改判 `feature`，置信度按 high。
- `scripts/route.mjs`：加两条用例（构建请求 + 纯排查请求各一条），现在 18/18。
- 反向保护：`fix the slow export path` 仍然走 `perf-issue`，构建动词不会盖掉真正的排查任务。

**判据**：`node scripts/route.mjs --test` 必须 18/18。

---

## L02. 验证步骤假设固定端口可用

**现象**：brief 里写「跑 `python3 -m http.server 8787` 验收」，结果端口被另一个进程占着，agent 起服务失败。它没有瞎编 200，而是用本地文件与服务端内容哈希比对，证明「200 确实是这个文件」——处理是对的，但这一步本来就不该失败。

**原因**：验收命令里写死了端口，等于把环境状态当成常量。

**修复（结构）**：

- `worker.md`：加硬规则——绑端口前先查占用，或换一个，并报告实际用的端口；不许假设固定端口可用。
- `scripts/preflight.mjs`：新增运行前检查，端口占用会直接报出来（`--port` 可指定）。
- brief 模板改为：端口用 `$PORT` 占位，由调用方注入，或让 agent 自己挑一个空闲端口并写进报告。

**判据**：`node scripts/preflight.mjs --port 8787` 能正确报 occupied/free。

---

## L03. 外部工具不可用时容易静默降级

**现象**：claude 在验收时连不上 chrome-mcp-server，它显式说明「降级到 Playwright MCP，非静默」——这次做对了。但规则里原本只有「工具缺失写一行 note」，没要求**必须把降级写进结论**。

**原因**：`Skipped in <harness>: <step>.` 允许写在过程里，报告里可以不提。

**修复（结构）**：

- `worker.md`：把降级写进 RETURN 的硬要求——任何降级或跳过的步骤，必须在结论里单独一行，不能只出现在过程日志。
- `agents/verifier.md`：验证者的报告必须列出「我没跑成的检查」，缺一项就是缺口。

**判据**：review 一份 agent 报告时，能看到降级项单独成行。

---

## L04. headless 模式的模型名和交互模式不一样

**现象**：`claude -p` 直接报 `[claude-code:unrecognized_model] {"model":"auto/deepseek-v4.1-flash"}`，然后卡住不产出。换成 `~/.claude/settings.json` 里的另一个条目 `auto/deepseek-v4.1-flash-1017[1m]` 就能跑。

**原因**：这个环境把 claude 接到了 magpie 代理，默认模型名是一个路由组别名，SDK/headless 路径不认；交互式 UI 走的是另一条解析链。

**修复（结构）**：

- `adapters/claude.md`：新增「headless 模式」一节，写明必须显式 `--model`，并给出从 settings.json 里挑一个真实条目的做法。
- `scripts/preflight.mjs`：检测到 claude 时，读 settings 的 model，若形如 `auto/...` 或含 `[`，提示「headless 可能不认，建议显式传 --model」。

**判据**：`node scripts/preflight.mjs` 的 claude 段能给出这条提示。

---

## L05. 浏览器验证每次都要重写，而且内置工具可能不可用

**现象**：验收一个 canvas 游戏，需要「打开页面 → 读运行时状态 → 按键 → 再读」。第一次是手写 playwright 脚本，第二次还得手写。同时宿主内置的 DOM eval 工具直接报 `Cannot read properties of undefined (reading 'trim')`，等于没有。

**原因**：验证能力没有沉淀成件，每次都靠现场发挥；而现场工具不一定能用。

**修复（结构）**：

- 新增 `scripts/browser-check.mjs`：给定 url + 表达式，采样两次，可选按键，断言某个字段「增长」或「改变」，收集 console/page error，失败退出码 1。
- playwright 解析顺序：项目 → `/opt/homebrew/lib/node_modules` → `~/.npm-global/...`，避免 ESM 下 `NODE_PATH` 不生效的坑（CJS require 才认）。
- 没有 playwright 时明确退出码 2 并说「手工验证并报告缺口」，不假装通过。

**用法**：

```bash
node scripts/browser-check.mjs --url http://localhost:8899/index.html \
  --expr "window.__game" --key Space --grow bullets
```

**判据**：`ok: true` + `exit 0`。实测坦克大战：`bullets 1 → 2`，`frames 77 → 106`，`consoleErrors: []`。

---

## L06. 一个会挂的验证工具能拖死整个 run

**现象**：坦克大战任务里，agent 把 `index.html` 写完（16.1K，代码正确），然后卡在浏览器验证上，7 分钟没有任何输出，报告一直不返回。产物是好的，但调用方拿不到任何结论。

**原因**：brief 只写了「用浏览器验证」，没写验证的时间预算。一个会阻塞的 MCP / headless 浏览器足以让整个 run 停在最后一公里。

**修复（结构）**：

- `worker.md`：验证步骤超过 2 分钟没有输出，判定为缺口——停掉它，写明没验证成什么，把报告交出来。不许让一个挂住的工具拖住整个 run。
- `scripts/browser-check.mjs`：把最容易挂的那一步换成自带 20s `goto` 超时、失败即退出码的脚本，而不是让 agent 自由发挥。
- brief 模板：验收命令优先给「一条能在 30 秒内返回的命令」，浏览器级验证作为可选加强，不是前置条件。

**判据**：任何一次 agent run，无论验证成败，都必须在 2 分钟内产出带证据的结论或明确缺口。

---

## 沉淀规则（写这份文件的规则）

1. 一条教训 = 一次真实失败。没跑过的不写。
2. 必须写「改了什么结构」，不写「下次注意」。
3. 每条给一条可执行的判据，能进 `selfcheck` 的就进。
4. 修完把判据跑一遍，把输出贴进当次报告。
