English: [README.en.md](README.en.md)

# pstack-any

把 pstack 的方法论内核提炼成**一个入口 skill + 七个配套 skill**，可以在 Claude Code、Codex、pi、eta、CodeBuddy、opencode 六家宿主里使用。

不是把上游 60 个 skill 再搬一遍。真正决定成败的是**顺序**：先有验证能力，再有路由，最后才是并行。缺第一段，后面只会更贵。

## 和上游 pstack 的关系

| | 上游 pstack | pstack-any |
| --- | --- | --- |
| skill 数量 | 60 | 8（入口 + 验证 + 6 个理解技能） |
| 入口正文 | `poteto-mode` 约 3600 词，每个子代理重读一遍 | 833 词（`wc -w` 实测），playbook 与原则按需读取 |
| 理解类技能 | 独立 6 个 | 正文逐字复制进本包 `skills/`，install 一并部署 |
| Cursor 依赖 | `Task`、`.cursor/rules`、Bugbot、Automations、`/loop` | 去掉，差异写进 `adapters/` |
| 模型角色 | Cursor 模型 slug | `models.json` + `inherit-parent` 回退 |
| 验证 | `create-verification-skill` | `pstack verify init` 直接产出可执行脚本 |

保留：五要素 prompt 法、验证优先、24 条原则、22 条 playbook 路由、只读调查、并行切片。

不保留：Cursor 专有的 Automations、Bugbot、云 agent，以及 `ketchup`、`make-bot-ui`。它们不在本包默认加载面。

## 包内有什么

| Skill | 作用 |
| --- | --- |
| `pstack-any` | 入口。先复述目标，选一条 playbook，带硬规则和原则索引 |
| `pstack-verify` | 读仓库，生成 `<repo>/.pstack/verify-<app>/`，带可执行 `verify.sh` 和功能地图 |
| `why` | 从 commit / PR 记录回答「为什么这样、为什么没选 Y」，区分作者原话与推断 |
| `how` | 只读探索代码库，讲清运行时流程与模块归属 |
| `in-your-own-words` | 动手前用自己的话复述目标与问题 |
| `teach` | 调 `how` + `why`，把一件事真正讲懂 |
| `reframe` | 给出这行的专业术语，再用术语重写描述 |
| `sharpen` | 把任务做深、不做大，然后重写 prompt |

入口只按包内相对路径路由这六个理解技能（`../<name>/SKILL.md`），不复制第二份正文。

22 条 playbook 与 24 条原则在 `skills/pstack-any/references/`，选中后才读对应一节，不整份预载。

## 安装

任意新机器，两条命令：

```bash
git clone https://github.com/ghost-guest/pstack-any ~/pstack-any
cd ~/pstack-any && ./bin/pstack install claude     # Windows: pstack.cmd install claude
```

`install` 的语义：

- 把包内 8 个 skill 以符号链接方式装进目标宿主的技能目录（mac / Linux）。
- 在 Windows 上 `pstack.cmd` 走 `bin/pstack.mjs`，用 junction 建目录链接，不需要管理员。
- 不复制正文，不做 hub 副本；包目录本身就是唯一源。
- 已经存在的链接直接重建，可反复执行。
- 同时把 `pstack` 链到 `~/.local/bin`（若该位置已有非链接文件，保持不动）。

装全部六家：

```bash
./bin/pstack install
```

先看不写：

```bash
./bin/pstack install --dry-run
```

装完必须开新会话。六家都在启动时扫描技能目录，当前会话不会热加载。

## 五分钟上手

第一次，先在你在意的仓库生成验证能力：

```bash
cd ~/path/to/repo
~/pstack-any/bin/pstack verify init . --name myapp
```

填掉生成的 `SKILL.md` 里所有 `TODO(agent)`，跑一次：

```bash
./.pstack/verify-myapp/scripts/verify.sh
```

之后每次让 agent 干活，用这个句式：

```text
/pstack-any CSV 导出在重试时丢最后一行，失败 job 是 4812。先复现再修。
完成判定：6 万行 fixture 每一行都导出。给我看修复前后的行数。
```

五要素：目标、可判定的完成条件、要看的证据、你已知的信息、真约束。刻意不给：怎么做、你猜的原因。

不确定用哪条 playbook 时，直接说目标，入口自己选。

## 六个宿主怎么触发

| Harness | 技能目录 | 触发 |
| --- | --- | --- |
| Claude Code | `~/.claude/skills` | `/pstack-any <目标>` |
| Codex | `~/.codex/skills` | `$pstack-any <目标>` 或 `use pstack-any:` |
| pi | `~/.pi/agent/skills` | `/skill:pstack-any <目标>` |
| eta / Alma | `~/.agents/skills` | 提示词点名 `use pstack-any:` |
| CodeBuddy | `~/.codebuddy/skills` | 提示词点名 `use pstack-any:` |
| opencode | `~/.config/opencode/skill` | skill 工具加载 ID `pstack-any`，或点名 |

完整工具映射、只读子代理回退、模型选择方式见 `adapters/<harness>.md`。

## 命令

| 命令 | 用途 |
| --- | --- |
| `pstack install [agent..]` | 链接 8 个 skill 到宿主目录，安装 CLI；`--dry-run` 只预览 |
| `pstack sync` | 修复已存在的链接，让它们重新指向当前包 |
| `pstack status` | 8 个 skill × 六家的链接状态 |
| `pstack doctor` | 缺失 skill、断链、错链、PATH |
| `pstack uninstall [agent..]` | 摘链接，包文件不动 |
| `pstack verify init [repo]` | 生成验证 skill 和可执行脚本 |
| `pstack verify run [repo]` | 跑生成的 `verify.sh` |
| `pstack panel` | 解析评审席位，打印不同 model id 与族数；不足 3 族时明写 n/3 并非零退出 |
| `pstack rules install claude` | 写 Claude Code 的角色模型规则 |
| `pstack principles [name]` | 查原则 |
| `pstack playbook [name]` | 查 playbook |
| `pstack route "<一句话>"` | 看入口路由到哪个理解技能；`--test` 跑 6 条判定，`--check-paths` 同时检查目标技能与入口引用的 `references/*.md` 都存在 |
| `pstack route --playbook "<一句话>"` | 看命中哪条 playbook；`--playbook --test` 跑 8 条判定 |
| `pstack harness` | 六家适配表 |
| `pstack lint` | 检查 skill 里有没有残留 Cursor 专有名词 |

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

`verify.sh` 依次跑 build、test、lint，可用 `PSTACK_SMOKE_URL` 加一条 HTTP 冒烟，证据落在 `.pstack/evidence/<timestamp>/`。

生成器只检测命令，不检测行为。`SKILL.md` 里的 `TODO(agent)` 必须由 agent 读代码补完。没跑过一次的验证技能只是草稿。

## 依赖与前提

- **不需要预先安装 hub，也不需要预先安装 pstack。** clone 下来的目录就是源；`install` 只建链接，不依赖任何外部 hub 目录。
- macOS / Linux：bash 3.2+、常规 coreutils（`grep`、`sed`、`awk`、`ln`、`readlink`）和 `jq`。`verify init` 的模板渲染还要 `python3`。
- Windows：Node.js ≥ 18，通过 `pstack.cmd` 或 `pstack.ps1` 调用 `bin/pstack.mjs`。目录链接用 junction，不需要开发者模式或管理员权限。
- `pstack panel` 读取包内 `models.json`。本机实测只有 2 个族可用，见下面「明确不做的事」。
- 装完或升级后必须开新会话，宿主才会重新扫描技能目录。

## 明确不做的事

- **不承诺省成本。** 公开语料里的三次对照都显示加 pstack 更贵：5 个小任务 $3.455 vs $2.435（约 1.4 倍）、同一个两行 bug 多 67%、同项目两遍 30 分钟变 1 小时。它们都是 n=1，方向一致、量级未定。只在需要复现、取证、设计取舍的活上开。
- **不覆盖 Cursor 专有能力。** Automations、Bugbot、云 agent、`ketchup`、`make-bot-ui` 不在本包；需要时去上游 pstack 用。
- **不做 X / GitHub 实时抓取。** 公开语料是静态调研，放在 `research/`，不是运行时能力。
- **不假装多模型评审是满的。** 本机 `pstack panel` 实测 `2/3`：有 deepseek、glm，缺 claude、gpt。命令会打印缺口并以非零退出，不允许静默退成一家。
- **不再造第三份技能副本。** 六家链接都指向本包 `skills/`；没有 hub 副本，也没有每宿主一份正文。

## 公开语料调研（静态证据）

`research/sources.tsv` 是对 X、Reddit、HN、博客的逐条摘录；`research/x-field-report.md` 是分层报告；`research/repro-726.md` 是本机对「引用原则但没读原则」的复现。

三次成本对照：

- @dwkim601：5 个带隐藏测试的小任务，两边都 15/15，加 pstack $3.455，不加 $2.435，约 1.4 倍。
- exploreday.in：同一个两行 bug fix，结果一致，成本多 67%。
- Rob O'Shaughnessy：同项目各做一遍，30 分钟变 1 小时，但抓到 3 个 agent 编造的「已完成」。

结论压成五条：

1. 先给仓库建 `verify-<app>`，没有它不开长任务。
2. 只对需要复现、取证、设计取舍的活开 `pstack-any`；小改走短循环。
3. 一次只推一个可验证单元，验完再下一个。
4. 并行只切独立切片，一个 worker 一个 worktree 或目录。
5. 多模型评审必须真的跨三个 provider family；不足三家就明说 `2/3`。

`research/load-proof/` 是六家真加载与路由粘性的实测记录，原始会话数据（`raw/`）不发布。

## 没验证的部分

- Windows 原生环境**未实测**：本机没有 Windows。`bin/pstack.mjs` 已做语法检查，并与 bash 版逐命令比对输出；实际 junction、`pstack.cmd`、PowerShell 执行仍待真机验证。
- pi、CodeBuddy、opencode 是否真的支持子代理，没有全部实测。适配层按「没有」处理，属于保守假设。
- `disable-model-invocation` 在非 Claude 宿主的行为，未全部验证。
- 多模型评审只证到 2 个族，第三族（claude / gpt）在本机网关不可用。

## 文件结构

```text
pstack-any/
  README.md            中文主文档
  README.en.md         English
  INSTALL.md           安装、升级、卸载
  SPEC.md              设计与契约
  plugin.json          包元数据
  NOTICE               上游归属
  LICENSE              MIT
  bin/pstack           macOS / Linux CLI
  bin/pstack.mjs       Windows / Node CLI
  bin/pstack.cmd       Windows 入口
  bin/pstack.ps1       PowerShell 入口
  skills/pstack-any/   入口 + references/playbooks.md + references/principles.md
  skills/pstack-verify/
  skills/why/  skills/how/  skills/in-your-own-words/
  skills/teach/  skills/reframe/  skills/sharpen/
  adapters/            六家映射
  models.json          角色 -> 模型
  research/            公开语料与实测记录
  templates/           验证技能模板
```

## 维护

上游 18 天出了 20 来个补丁版本。不要追每个版本。改动集中在三处：playbook、原则、验证流程；这三处变了才需要重新提炼。

改完跑：

```bash
./bin/pstack lint
./bin/pstack route --test --check-paths
./bin/pstack route --playbook --test
./bin/pstack install
./bin/pstack doctor
```

## 许可

MIT。上游 pstack 0.15.51（commit `ab87fbc`），作者 Lauren Tan（poteto）。六个理解技能正文逐字取自上游，同一 MIT 许可；详见 `NOTICE` 与 `LICENSE`。
