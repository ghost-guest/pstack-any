# pstack-any

[pstack](https://github.com/cursor/plugins/tree/main/pstack) 的提炼版：**8 个 skill**，装在任意 agent 里都能用。

原版有 60 个 skill，多数是 Cursor 专用的。这里只留判断规则和执行流程，砍掉 Cursor 专有面，再补上几件让规则能自动生效的检查。

---

## 8 个 skill

| skill | 什么时候用 | 你会拿到什么 |
| --- | --- | --- |
| **pstack-any** | 一个非平凡的工程任务：修 bug、加功能、重构、调性能、review | 选定一个 playbook，按要求一步步做，最后给可复现的证据 |
| **pstack-verify** | 需要证明「这东西真的能用」 | 生成一个项目内的验证 skill，驱动真实应用并留下产物 |
| **how** | 「这段代码是怎么跑的」 | 只读探索后的架构解释，够你在里面动手 |
| **why** | 「为什么这么设计」「当初为什么选 Y」 | 从提交和 PR 讨论里引用作者原话，标注推断，说明记录答不了什么 |
| **teach** | 「教我这件事」 | 跑 how + why，合成一份能听懂的解释 |
| **reframe** | 「这行里专业的词是什么」 | 8–12 个术语 + 相邻领域类比 + 用新词重写你的描述 |
| **sharpen** | 「这个任务怎么做得更深」 | 四个追问 + 重写后的 prompt |
| **in-your-own-words** | 「我是不是没说清」 | 复述你真实想达成的目标，让你一眼看出偏差 |

---

## 每个 skill 具体做什么

### pstack-any — 入口

拿到任务先路由到 22 个 playbook 中的一个，然后按那一节做。核心三条：

- 先深再快，不先写代码
- 在真实产物上证明，不用编译通过或自我汇报代替
- 一次只推进一个可验证单元

```text
use pstack-any: 导出接口重试时会写重复行，先复现再修
```

它会选 `bug-fix`，先把复现跑出来，再改，最后给你修前/修后的原始输出。

**22 个 playbook**（每个一到两页，只读你选中的那个）：

| 场景 | playbook | 场景 | playbook |
| --- | --- | --- | --- |
| 修 bug | `bug-fix` | 加功能 | `feature` |
| 重构 | `refactoring` | 性能 | `perf-issue` |
| 理解现状 | `investigation` | 一次性原型定方案 | `prototype` |
| 一个指标持续优化 | `hillclimb` | 对比模型/提示词 | `eval` |
| 看单个 PR | `babysit` | 提 PR | `opening-a-pr` |
| 合并一叠 PR | `shipping` | 批量 PR 自动到合并 | `autopilot-full` |
| 批量 PR 停在已验证 | `autopilot-stack` | 一直跑到做完 | `autonomous-run` |
| 多阶段计划 | `multi-phase-plan` | 接着别人的会话 | `session-pickup` |
| 安全暂停 | `pause-safely` | 线上进程诊断 | `runtime-forensics` |
| 读已有 profile | `trace-forensics` | 像素级还原 | `visual-parity` |
| 写/改 skill | `authoring-a-skill` | 清 worktree | `worktree-cleanup` |

**24 条原则**，每条一个名字，用得上时点它一下就行：

懒汉协议 · 基础思维 · 从第一性原理重设计 · 攻击前提 · 先减后加 · 降低读者负担 · 面向结果执行 · 体验优先 · 穷尽设计空间 · 造杠杆 · 建模领域 · 边界纪律 · 类型系统纪律 · 操作幂等 · 先迁移调用方再删旧 API · 共享状态先隔离 · 证明它能跑 · 修根因 · 排成可验证的单元 · 测行为不测实现 · 解释这个数字 · 守住上下文窗口 · 不要卡在人身上 · 把教训编码进结构

### pstack-verify — 验证 skill 的生成器

pstack 里最值钱的一件，也是最多人推荐先装的。它给项目生成一个 `verify-<app>` skill：一个有 CLI 入口、能驱动真实应用、每次跑都留证据的验证器。

```text
use pstack-verify: 给这个导出功能做一个验证 skill
```

生成后你得到的不是一段说明，是一条命令。agent 每次改完跑它，拿到的是真实输出，不是「我觉得改好了」。

### how — 它怎么跑

只读探索，产出给资深工程师看的架构解释。改了什么地方会影响什么，东西该放在哪一层。

```text
use how: 初始化流程是怎么跑起来的
```

不会改任何文件。

### why — 为什么是这样

不看代码，看记录：引入这个设计的提交、后续每一次改动、相关的 PR 讨论。引用作者写的原话，自己的推断标成推断，记录里没有的就直说没有。

```text
use why: 当初为什么选轮询而不是事件
```

### teach — 教我

跑 `how` 和 `why`，把两边结果合成一份从「这东西是什么」讲起的解释。按你的问题决定深度，不堆术语，不上课。

```text
use teach: 给我讲讲这个调度器
```

### reframe — 专业的词

从你自己的代码和描述出发，给 8–12 个术语，按「能多大程度改变你要做的东西」排序。每个词给一句解释、一个真实用了这个词的项目、以及它让你能向 agent 要什么。再挑两三个相邻领域做类比，最后用新词重写你的描述。

```text
use reframe: 我在做一个「让 agent 自己改自己提示词」的东西
```

### sharpen — 做得更深，不是更大

先回答四个问题：这行顶尖的人会做什么你没要求的、他们会从什么原始材料开始、用什么方法和工具、除了你我之外什么能证明结果是对的。然后按这个重写你的 prompt。

```text
use sharpen: 写一份新计费服务的接入文档
```

### in-your-own-words — 我理解对了吗

两句话，复述你真实想解决的问题。理解错了，在这里纠正只要一条消息。

```text
use in-your-own-words: 把刚才那段需求复述一遍
```

---

## 安装

```bash
git clone https://github.com/ghost-guest/pstack-any.git
cd pstack-any
node skills/pstack-any/scripts/install.mjs          # 预览会链到哪几家
node skills/pstack-any/scripts/install.mjs --yes    # 建链接
```

支持 Claude Code、Codex、pi、eta、Alma、CodeBuddy、opencode。装完**开新会话**，多数 harness 只在启动时扫描 skill。

单独装某一个也行，把那个目录链进你的 skills 目录即可。

---

## 附带的工具（不是本体，用得上再用）

这几个脚本是跑真实任务时踩坑踩出来的，不装也不影响 8 个 skill 的使用。

| 命令 | 作用 |
| --- | --- |
| `node scripts/route.mjs "<任务>"` | 不靠模型判断，直接看会路由到哪个 playbook，18 条用例自测 |
| `node scripts/selfcheck.mjs` | 30 项完整性检查 |
| `node scripts/preflight.mjs` | 端口占用、CLI 是否在、headless 模型陷阱 |
| `node scripts/browser-check.mjs --url <u> --expr "<js>"` | 真浏览器跑一遍，按键、断言、收集控制台报错 |
| `node scripts/evidence.mjs` | 从 X 拉公开反馈、打分、写证据台账（29 条来源） |
| `extras/multi-agent/` | 需要同时开多个 agent 时，生成互不打架的 brief，外加一道证据门 |

关于最后两个：

- **X 证据**是为了回答「这个做法到底有没有人验证过」。结论在 `skills/pstack-any/references/best-practices.md`，20 条，每条带来源编号和强度。
- **多 agent** 拆到了 `extras/multi-agent/`，默认是单 agent。只在任务能干净切开、且已有可驱动验证面时才用；两者缺一，并行只会放大返工。

`references/field-lessons.md` 记着这些检查为什么存在——每条都是真跑失败后补的。

---

## 目录

```
skills/
  pstack-any/          入口 skill：22 playbook + 24 原则 + 路由 + 证据门
  pstack-verify/       验证 skill 生成器
  how/ why/ teach/ reframe/ sharpen/ in-your-own-words/
  pstack-any/references/    playbooks · principles · best-practices · field-lessons
  pstack-any/scripts/       route · selfcheck · preflight · browser-check · evidence
  pstack-any/adapters/      8 家 harness 的工具映射
extras/multi-agent/    可选：swarm / arena / interrogate / verify 的 brief 生成 + 证据门
research/              29 条来源的现场报告
examples/              three.js 场景 + canvas 坦克大战（都验过）
bin/pstack             包级 CLI：install / sync / status / doctor
```

---

## 边界

- **X 全文搜索已关闭**，采集是「账号时间线 + 单条帖子」，不是全站搜索。
- **上游会漂移**，本包对齐 pstack 0.15.51（`ab87fbc`）。
- **小活别开重流程**：改动 ≤2 个文件、无跨模块约定，直接做，跑一次测试就够。

## 版本

`2.0.0` — 8 个 skill + 22 playbook + 24 原则；比 1.0 多了实战教训台账、运行前体检、真浏览器验证。

License: MIT（同上游）。上游作者 Lauren Tan。
