# X evidence ledger

Generated: 2026-12-06T09:24:40.009Z  |  topic: ``  |  observations: 29  |  strong: 5

> Read before claiming a workflow is proven. Every row is a real public post.
> A `weak` claim needs a second independent source before it changes a playbook.

## Coverage limits

- Collection is **account timelines + individual posts**, not full-text X search. X closed anonymous search; an agent finds URLs with its own web search and pipes them through `fetch-url`.
- Deleted, protected, or out-of-window posts are absent. Absence is not evidence of absence.
- Reach is a proxy for exposure, not quality. It is weighted below specificity and corroboration.

## Ranked claims

| # | score | strength | claim | source | date | reach |
|---|---|---|---|---|---|---|
| 1 | 73 | strong | add /poteto-mode in front of any prompt you want done rigorously 3. | [@poteto](https://x.com/poteto/status/2110757066709356851) | 2026-10-15 | ♥0 · ⇄0 |
| 2 | 70 | strong | 2500 PR 演讲下的第三方反馈：最大痛点是记不住该用哪条命令；作者同日开 /poteto-help My biggest issue with poteto mode is... | [@unknown](https://x.com/poteto/status/2106918870296744247) | 2026-10-05 | ♥0 · ⇄0 |
| 3 | 69 | strong | 作者自述：pstack 是把自己观察到的失败模式写成 skill，核心是 /poteto-mode 路由到 playbook；末尾自己警告多模型很贵 btw a word of caution if you're price conscious: using multiple agents, especially frontier ones, use a lot of expensive tokens. | [@poteto](https://x.com/poteto/status/2058975157503570132) | 2026-08-23 | ♥0 · ⇄0 |
| 4 | 64 | strong | 审计 4 个 Claude Code 会话里 18 次 poteto-mode：读 principle-*/SKILL.md 0 次、读 playbook 0 次，其中一个会话照样引用原则 The agent read a principle-*/SKILL.md file in 0 runs and a playbook file in 0 runs. | [@boom-bang](https://github.com/cursor/plugins/issues/726) | 2026-10-19 | ♥0 · ⇄0 |
| 5 | 64 | strong | 整套 Cursor 专有面（Task 参数、模型 slug、/loop、routines）需要一张映射表，官方没有，社区自己写了约 70 个文件的适配 Adds one map, skills/poteto-mode/references/harnesses.md, with the Claude Code and Codex equivalent of each Cursor concept | [@maxfabian25](https://github.com/cursor/plugins/issues/601) | 2026-10-13 | ♥0 · ⇄0 |
| 6 | 58 | moderate | far better to use those tokens on empirical combined with formal verification. | [@poteto](https://x.com/poteto/status/2117437607940681849) | 2026-11-03 | ♥0 · ⇄0 |
| 7 | 55 | moderate | Claude Code 的 delegate 工具表里根本没有 TodoWrite；需要 spawn 的步骤被 skip 且无人发现 Cite only principles whose leaf SKILL.md you read this session makes read none, cite none the cheapest compliant path. | [@ethanyoq](https://github.com/cursor/plugins/issues/864) | 2026-10-24 | ♥0 · ⇄0 |
| 8 | 55 | moderate | Claude Code 里 poteto-mode 要求跑 cursor-team-kit 的 /deslop，但该插件在 Claude 侧装不上，这一步跑不了 Claude Code users can't install that plugin, so the step can't run. | [@omarmalave](https://github.com/cursor/plugins/issues/1012) | 2026-10-27 | ♥0 · ⇄0 |
| 9 | 51 | moderate | 同一 bug 对照：两边都修好；pstack 多了分支、失败与修复两个 commit、修前/修后原始输出；时间 21s→30s、费用 $0.21→$0.39 代價是時間從 21 秒變 30 秒，費用從 0.21 美元變 0.39 美元，差不多兩倍。 | [@維維-ai-技術工坊-技術同溫層](https://www.youtube.com/watch?v=MU00cYD-3jU) | 2026-10-28 | ♥0 · ⇄0 |
| 10 | 47 | moderate | 第一手跑 bug fix + 几个 feature：快、代码干净、独立评审无发现；但三条 friction（模型默认/token/必须能验证） It costs tokens on purpose. | [@ali-irz](https://aliirz.com/the-factory-comes-after-the-loop) | 2026-11-20 | ♥0 · ⇄0 |
| 11 | 46 | moderate | 在 Claude Code / Codex / Grok / Muse 里直接移植同一套文件运行，并逐项记录差异 The copy I run in Claude Code, Codex, Grok and Muse is a direct port of the same files. | [@justmao](https://justmao.com/en/posts/pstack-understand-design/) | 2026-11-17 | ♥0 · ⇄0 |
| 12 | 45 | moderate | 两天约 12 个 PR，diff 都在 3–200 行、好读；他认为最值钱的是 poteto-agent 包装和可扩展的原则层 Every one of them was somewhere between three and two hundred lines of code, mostly bug fixes and refactorings. | [@kayvane](https://kayvane.com/posts/building-a-multi-skill-system) | 2026-05-28 | ♥0 · ⇄0 |
| 13 | 39 | moderate | 有用户在空仓库里用不动；作者只回了“我从不用 plan mode”，没有正面解决 I still struggle trying to use pstack in a completely empty repo but I love it for brownfield work. | [@unknown](https://x.com/poteto/status/2098116500460798276) | 2026-09-10 | ♥0 · ⇄0 |
| 14 | 39 | moderate | 第三方正面：丢 CWV 截图进 Cursor + /poteto-mode，指标变全绿 /poteto-mode is unreal grabbed a few cwv screenshots, dropped them in cursor, turned on /poteto-mode starts cooking now our cwv is all green | [@unknown](https://x.com/damonchen/status/2092428977495503104) | 2026-08-26 | ♥0 · ⇄0 |
| 15 | 37 | weak | 社区把 pstack 拆成 父/实现/评审 三供应商；外部 worker 不继承 parent 的 MCP；退出码只证明响应形状 External workers do not inherit the parent's MCP connections, so tasks that need those tools must stay with the parent or an appropriate native agent. | [@u-combinationok2374](https://www.reddit.com/r/LLMDevs/comments/1wtz6jc/open_pstack_assigning_implementation_and_review/) | 2026-10-01 | ♥0 · ⇄0 |

## What the strongest sources actually do

### add /poteto-mode in front of any prompt you want done rigorously 3.

- Source: [x:2110757066709356851](https://x.com/poteto/status/2110757066709356851) · @poteto · 2026-10-15 · score 73 · corroborated by 3
- Verbatim: "官方十秒教程三步：setup-pstack 选预算 → 前缀 poteto-mode → 不确定用 poteto-help 1. run /setup-pstack and choose your budget 2. add /poteto-mode in front of any prompt you want done rigorously 3. ask /poteto-help whenever you're unsure what pstack skills to use"

### 2500 PR 演讲下的第三方反馈：最大痛点是记不住该用哪条命令；作者同日开 /poteto-help My biggest issue with poteto mode is..

- Source: [x:2106918870296744247](https://x.com/poteto/status/2106918870296744247) · @unknown · 2026-10-05 · score 70 · corroborated by 2
- Verbatim: "2500 PR 演讲下的第三方反馈：最大痛点是记不住该用哪条命令；作者同日开 /poteto-help My biggest issue with poteto mode is... i don't remember which command to use when!"

### 作者自述：pstack 是把自己观察到的失败模式写成 skill，核心是 /poteto-mode 路由到 playbook；末尾自己警告多模型很贵 btw a word of c

- Source: [x:2058975157503570132](https://x.com/poteto/status/2058975157503570132) · @poteto · 2026-08-23 · score 69 · corroborated by 6
- Verbatim: "作者自述：pstack 是把自己观察到的失败模式写成 skill，核心是 /poteto-mode 路由到 playbook；末尾自己警告多模型很贵 btw a word of caution if you're price conscious: using multiple agents, especially frontier ones, use a lot of expensive tokens."

### 审计 4 个 Claude Code 会话里 18 次 poteto-mode：读 principle-*/SKILL.md 0 次、读 playbook 0 次，其中一个会话照样

- Source: [github:s-github-com-cursor-plugins-issues-726](https://github.com/cursor/plugins/issues/726) · @boom-bang · 2026-10-19 · score 64 · corroborated by 5
- Verbatim: "审计 4 个 Claude Code 会话里 18 次 poteto-mode：读 principle-*/SKILL.md 0 次、读 playbook 0 次，其中一个会话照样引用原则 The agent read a principle-*/SKILL.md file in 0 runs and a playbook file in 0 runs."

### 整套 Cursor 专有面（Task 参数、模型 slug、/loop、routines）需要一张映射表，官方没有，社区自己写了约 70 个文件的适配 Adds one map, 

- Source: [github:s-github-com-cursor-plugins-issues-601](https://github.com/cursor/plugins/issues/601) · @maxfabian25 · 2026-10-13 · score 64 · corroborated by 5
- Verbatim: "整套 Cursor 专有面（Task 参数、模型 slug、/loop、routines）需要一张映射表，官方没有，社区自己写了约 70 个文件的适配 Adds one map, skills/poteto-mode/references/harnesses.md, with the Claude Code and Codex equivalent of each Cursor concept"

## Cross-source checks (not X)

| source | observed | facts |
|---|---|---|
| [gh-cursor-plugins](https://github.com/cursor/plugins) | 2026-12-06 | stars=21989, forks=2768, openIssues=762, issuesAndPrsMentioningPstack=584, lastPush=2026-12-05T22:25:54Z |
| [pstack-plugin-json](https://github.com/cursor/plugins/tree/main/pstack) | 2026-12-06 | version=0.15.51, skills=60, playbooks=22, principles=24 |
| [learn-pstack-zh](https://pstack.ganhai.cloud/from-poteto/complete-guide-pt-1-zh/) | 2026-12-06 | language=zh-CN, form=translated author guide, multi-part |

- **gh-cursor-plugins**: adoption is real and active; most pstack issues/PRs are the author's own release PRs, not user complaints
- **pstack-plugin-json**: maintenance is continuous; version drift is the main portability risk for a fork
- **learn-pstack-zh**: Chinese-speaking readers need the guide translated; an English-only skill loses this audience

## Scoring

`score = 0.30·corroboration + 0.22·specificity + 0.18·authority + 0.10·reach + 0.12·outcome + 0.08·recency`

- corroboration: independent authors making the same point (token overlap ≥ 0.12 or ≥4 shared terms)
- specificity: numbers, commands, paths, before/after values
- authority: does the author ship the thing, or is it a reader
- reach: likes and reposts, log-scaled. **Missing counts score neutral (0.3), never zero**
- outcome: does the post report a result rather than an opinion
- recency: 180-day half-life

`strong` = score ≥ 62 **and** at least one independent corroborator. Everything else is a lead, not a finding.
