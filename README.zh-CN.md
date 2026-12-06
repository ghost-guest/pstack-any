# pstack-any

[English](README.md) | 简体中文

把 pstack 的方法论内核提炼成一个**六家 agent 通用的入口 skill**：一个入口、22 条 playbook、二十四条原则、一个验证技能生成器、一个信号读取器。

不是把 60 个 skill 再搬一遍。上游 60 个技能里真正决定成败的是**顺序**：先有验证能力，再有路由，最后才是并行。缺第一段，后面只会更贵。

## 和 pstack 的关系

| | 上游 pstack | pstack-any |
| --- | --- | --- |
| skill 数量 | 60 | 3（入口 + 验证 + 信号） |
| 入口正文 | `poteto-mode` 约 3600 词，每个子代理重读一遍 | 811 词（实测 `wc -w`），playbook 与原则按需读取 |
| 理解类技能 | 独立 6 个 | 不复制，入口按名字路由到 hub 原件 |
| Cursor 依赖 | `Task`、`.cursor/rules`、Bugbot、Automations、`/loop` | 全部去掉，差异写进 `adapters/` |
| 模型角色 | Cursor 模型 slug | `models.json` + `inherit-parent` 回退 |
| 验证 | `create-verification-skill` | `pstack verify init` 直接产出可执行脚本 |

保留：五要素 prompt 法、验证优先、24 条原则词表、playbook 路由、只读调查、并行切片。

不保留：Cursor 专有的 Automations、Bugbot、云 agent、`ketchup` 视频版、`make-bot-ui`。它们在 hub 里仍有原件，只是不进入默认加载面。

## 装了什么

| Skill | 作用 |
| --- | --- |
| `pstack-any` | 入口。先复述目标，选一条 playbook，带硬规则和原则索引 |
| `pstack-verify` | 读仓库，生成 `<repo>/.pstack/verify-<app>/`，带可执行 `verify.sh` 和功能地图 |
| `pstack-pulse` | 拉 X / GitHub 的真实使用信号，分层证据，输出采用建议 |

六个理解类技能**不在这个包里**，也不复制：

`why` · `how` · `in-your-own-words` · `teach` · `reframe` · `sharpen`

它们在 hub 根有唯一副本，已经链给六家。入口只按绝对路径路由：`~/Desktop/skillHUB/<name>/SKILL.md`。

## 安装

```bash
cd ~/Desktop/skillHUB
./.plugins/pstack-any/bin/pstack install
```

安装会做四件事：把 3 个 skill 部署到 hub 根、链给六个 harness、把 `pstack` 放到 `~/.local/bin`、刷新 `manifest.json`。

先看不写：

```bash
./.plugins/pstack-any/bin/pstack install --dry-run
```

验证：

```bash
pstack status          # 每个 skill 在六家的链接状态
pstack doctor          # 断链、副本漂移、PATH、X token
pstack route --test    # 六句触发话 -> 六个理解技能
./skillhub doctor      # hub 全量检查
```

装完要开新会话，skill 列表在会话启动时加载。

## 五分钟上手

第一次，先在你在意的仓库生成验证能力：

```bash
cd ~/path/to/repo
pstack verify init . --name myapp
```

然后填掉生成的 `SKILL.md` 里所有 `TODO(agent)`，跑一次：

```bash
./.pstack/verify-myapp/scripts/verify.sh
```

之后每次让 agent 干活，都用这个句式：

```text
/pstack-any CSV 导出在重试时丢最后一行，失败 job 是 4812。先复现再修。
完成判定：6 万行 fixture 每一行都导出。给我看修复前后的行数。
```

五要素：目标、可判定的完成条件、要看的证据、你已知的信息、真约束。刻意不给：怎么做、你猜的原因。

不确定用哪条 playbook 时，直接说目标，入口自己选。

## 命令

| 命令 | 用途 |
| --- | --- |
| `pstack install [agent..]` | 部署 + 链接 + 安装 CLI |
| `pstack sync` | 母本 -> hub，修已存在的链接，最后 `diff -rq` 校验 |
| `pstack status` | 三个 skill 在六家的状态 |
| `pstack doctor` | 断链、漂移、PATH、X token |
| `pstack uninstall [agent..]` | 摘链接，hub 副本不动 |
| `pstack verify init [repo]` | 生成验证 skill 和脚本 |
| `pstack verify run [repo]` | 跑生成的 `verify.sh` |
| `pstack pulse "<topic>"` | 拉 X / GitHub 信号，写 digest |
| `pstack panel` | 解析评审席位，打印不同 model id 与族数；不足 3 族时打印 n/3、缺哪族，并非零退出 |
| `pstack rules install claude` | 写 Claude Code 的角色模型规则 |
| `pstack principles [name]` | 查原则 |
| `pstack playbook [name]` | 查 playbook |
| `pstack route "<一句话>"` | 看入口该路由到哪个理解技能 |
| `pstack route --playbook "<一句话>"` | 看入口该命中哪个 playbook（`--playbook --test` 跑 8 条判定） |
| `pstack harness` | 六家适配表 |
| `pstack lint` | 检查 skill 里有没有残留 Cursor 专有名词 |

## 从 X 和公开语料得到的用法结论

先说清来源：本机没有 X 凭证，实时 X API 返回 401；`r.jina.ai` 被拦截；nitter 已下线。以下整理来自队友落盘的 `research/sources.tsv`（对 X、Reddit、HN、博客的逐条摘录），以及我直接查的 GitHub API。**不是**我实时抓的 X 时间线。

证据强度分三档：作者自述、第三方单次实测、社区转述。

### 1. 先建验证，再谈其他

@poteto 2026-09-01 的原话是 "The most critical skill to have in your toolbox is a high quality verification skill."（作者自述，强）

这条和所有第三方实测方向一致：pstack 的收益来自"agent 能自己证明做对了"，不是来自 60 个 skill 本身。

### 2. 简单活纯亏，取证活才回本

- @dwkim601 用 sonnet 跑 5 个带隐藏测试的小任务：两边都是 15/15，加 pstack 花 $3.455，不加花 $2.435，约 1.4 倍（第三方单次实测，中）。
- exploreday.in 同一个两行 bug fix：结果一致，成本多 67%（第三方单次实测，中）。
- Rob O'Shaughnessy 同项目各做一遍：30 分钟变 1 小时，但抓到 3 个 agent 编造的"已完成"（第三方单次实测，中）。

结论写进入口：两行 bug、纯格式、一次性小改，不要走重流程。`pstack-any` 自己也遵守这条。

### 3. 并行只在切片干净时成立

社区第一手记录里反复出现的失败点是：多个 worker 写同一个文件、共享同一个分支、外部 worker 拿不到父会话的 MCP 连接。所以 `parallel` playbook 的第一条是"只沿无共享可变状态的边界切"。

### 4. 功能地图会过期

Matt Pocock 2026-09-25 的保留意见：feature map 这类文档"goes stale quickly and can confuse agents if it's not kept up to date"（第三方，中）。

所以 `pstack-verify` 把维护写进流程：代码变了要重跑一次，过期地图比没有地图更危险。

### 5. 对抗式评审不是默认动作

@poteto 2026-11-03 自己转向："adversarial reviews mostly a waste of tokens"，更愿意把 token 花在经验验证和形式化验证上（作者自述，强，但属于观点变化）。

所以 `interrogate` 留在 hub，不进入默认加载面。需要时点名。

### 最优用法，压成五条

1. 先给仓库建 `verify-<app>`，没有它不开长任务。
2. 只对需要复现、取证、设计取舍的活开 `pstack-any`；小改走短循环。
3. 一次只推一个可验证单元，验完再下一个。
4. 并行只切独立切片，一个 worker 一个 worktree 或目录。
5. 多模型评审必须真的跨三个 provider family；不足三家就明说"2/3"，不许静默退成一家。

## 六家适配

| Harness | Skill 目录 | 子代理 | 只读探索 | 规则/注入 |
| --- | --- | --- | --- | --- |
| Claude Code | `~/.claude/skills` | `Agent` | `Explore` | `~/.claude/rules/` |
| Codex | `~/.codex/skills` | `spawn_agent` | 禁止编辑的 brief | `AGENTS.md`，可选 hooks |
| pi | `~/.pi/agent/skills` | 无确认 | 主线程 | `AGENTS.md` |
| eta / Alma | `~/.agents/skills` | `spawn_agent` | 禁止编辑的 brief | persona + `AGENTS.md` |
| CodeBuddy | `~/.codebuddy/skills` | 无确认 | 主线程 | `AGENTS.md` |
| opencode | `~/.config/opencode/skill` | 无确认 | 主线程 | `AGENTS.md` |

完整映射见 `adapters/`。三家没有确认子代理的宿主，`how` 降级为主线程只读探索，并在回复里写一行说明。

`disable-model-invocation` 只在 Claude Code 有确定语义。其余宿主当作"描述可能进上下文"来处理，所以入口和三个 skill 的 description 都写得很短。

## 验证生成器

```bash
pstack verify init <repo> --name <app>
```

检测 Node / Python / Rust / Go / Swift / Make，写出：

```text
<repo>/.pstack/verify-<app>/SKILL.md
<repo>/.pstack/verify-<app>/scripts/verify.sh
<repo>/.pstack/verify-<app>/features/README.md
```

`verify.sh` 会依次跑 build、test、lint，可用 `PSTACK_SMOKE_URL` 加一条 HTTP 冒烟，证据落在 `.pstack/evidence/<timestamp>/`。

生成器只检测命令，不检测行为。`SKILL.md` 里的 `TODO(agent)` 必须由 agent 读代码补完。没跑过一次的验证技能只是草稿。

## pulse：X 和 GitHub 信号

```bash
pstack pulse "pstack" --source all --limit 50
```

X 需要 `X_BEARER_TOKEN`；没有就跳过并明确写出来，不编造。GitHub 免费但限流，可设 `GITHUB_TOKEN`。也可以把手工收集的帖子存成 JSON 用 `--from` 导入。

输出是 `~/.pstack/pulse/<时间>-<主题>/digest.md`，按点赞/反应排序，附证据分层表。`pstack-pulse` skill 负责把 digest 变成"采用 / 改造 / 放弃"的决策。

## 依赖与前提

- `bash` 3.2+、`python3`、`jq`、`curl`。
- 本仓库是包的内容，不是完整 hub。CLI 默认把 `<包>/../..` 当 hub；只有放到 `<hub>/.plugins/pstack-any/`，或设置 `PSTACK_HUB`，`install` / `sync` / `status` / `doctor` 才成立。
- 纯 clone 里可直接跑：`./bin/pstack --help`、`lint`、`route --test`、`route --playbook --test`、`principles`、`playbook`、`harness`、`panel`、`verify init`。预期结果是 `lint: ok`、`route: 6/6`、`playbook-route: 8/8`；`panel` 在本机应打印 `2/3` 并非零退出。
- 纯 clone 里跑不了：`install`、`sync`、`status`、`doctor`（都依赖 hub 目录和六家链接）。`route` 能打印名字，但六个理解技能不在本仓库，指向的 hub 原件也不存在。
- 六个理解技能（`why` / `how` / `in-your-own-words` / `teach` / `reframe` / `sharpen`）是外部依赖；入口默认按 `~/Desktop/skillHUB/<name>/SKILL.md` 路由，hub 在别处要改这六行。
- `pulse` 需要网络；X 分支要 `X_BEARER_TOKEN`，没有就明确跳过，GitHub 分支可用但有限流。

## 没验证的部分

- pi、CodeBuddy、opencode 是否真的支持子代理，没有实测数据。适配层按"没有"处理，属于保守假设。
- `disable-model-invocation` 在非 Claude 宿主的行为，未知。
- 本机没有 X token，`pulse` 的 X 分支只做了错误路径测试，没有跑通真实搜索。
- `pstack pulse` 的 GitHub 分支已实跑（10 条结果，见 `~/.pstack/pulse/`）。
- 验证生成器在临时 Node 仓库实跑过：build/test/lint 三项 PASS，证据目录生成。

## 文件结构

```text
.plugins/pstack-any/
  README.md            本文
  INSTALL.md           安装与卸载
  plugin.json          包元数据
  NOTICE               上游归属
  LICENSE              MIT
  bin/pstack           CLI
  skills/pstack-any/   入口 SKILL.md + references/playbooks.md + references/principles.md
  skills/pstack-verify/
  skills/pstack-pulse/
  adapters/            六家映射
  models.json          角色 -> 模型
  research/sources.tsv X/公开语料证据
  templates/           验证技能模板
```

## 维护

上游 18 天出了 20 来个补丁版本。不要追每个版本。改动集中在三处：playbook、原则、验证流程；这三处变了才需要重新提炼。

改完跑：

```bash
pstack lint
pstack route --test
pstack install --no-deploy
pstack doctor
./skillhub doctor
```
