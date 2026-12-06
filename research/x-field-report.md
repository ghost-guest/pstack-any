# pstack 现场报告：人们实际怎么用、用出什么、在哪里放弃

- 调研对象：pstack / poteto-mode / poteto 的 skills（Lauren Tan 开源，MIT，Cursor 插件）
- 本机核对基准：`<upstream-snapshot>/.plugins/pstack`（发布时已归一化），`plugin.json` version **0.15.51**；实测 `find skills -name SKILL.md | wc -l` = **60**、`playbooks/` = **22**、`principle-*` = **24**、`disable-model-invocation: true` 命中 **59/60**
- 检索范围：X（含镜像 nitter / threadnavigator / unroll）、Reddit、Hacker News、博客、YouTube、GitHub Issues
- 证据编号 S01–S29 对应同目录 `sources.tsv`；每条结论后括号内是编号
- 版本警告：绝大多数第三方实测跑在 0.15.25–0.15.46 上，本机是 0.15.51。下面标了版本的地方别跨版本套用

---

## ① 谁在用什么、怎么用

**三类人，用法差别很大。**

**A. 只装不吃的人（最大群体）**
把 pstack 当"防手滑"的壳：装完只在关键任务前缀一句 `/poteto-mode`，其余不管。
- 原话：「The best use is to just say "/poteto-mode [describe what you want done]". Pstack is super sophisticated, but the best use of it is not to get in the weeds of calling specific sub-skills.」（S11，u/explorioapp）
- 官方同一口径：「run /setup-pstack and choose your budget / add /poteto-mode in front of any prompt」（S03）
- 甚至有人拿它当"自律工具"：「if you want to control your project, you need to set constraints and use tools that help you avoid falling into vibe coding... I use Poteto's pstack plugin with some modifications on top.」（S12，u/ZealousidealArmy121——注意他自己改了）

**B. 编排派：把 pstack 当调度层，底下接多家供应商**
- 帖子原话：「keep Codex as the parent, assign implementation to devin:swe-2@high, and assign review to Claude」（S13，r/LLMDevs 的 Open Pstack 维护者）
- 另一个人把主协调当成最贵的那颗棋子：「the main orchestrator should be the best model」（S11 同帖评论者 u/Effective_Purple1054）
- 有人给了比例：「about 80% Composer, 20% Grok or some other higher-capability model」（S11，u/explorioapp）

**C. 移植派：离开 Cursor 跑**
- 「The copy I run in Claude Code, Codex, Grok and Muse is a direct port of the same files.」（S19，justmao，钉死 0.15.43 / Claude Code 2.1.326）
- 至少三套民间移植存在且都还开着：Open Pstack（S13）、`pstack-claude`、`pstack-harness-adaptations`（S23）

**他们实际最常用的是哪些 skill？** 按被不同来源提到并可交叉对照的次数：
1. `/poteto-mode` 路由（几乎全部来源）
2. `/create-verification-skill` + feature map（S02、S16、S24、S26、S27）
3. `/unslop`（S14、S24、S26——HN 上是有人主动推荐给别人，这是唯一一条"非 Cursor 用户也在用"的 skill）
4. `/correct`（S16 明确说"团队最该先偷的是这个"、S19、S29）
5. `/architect` / `/arena` / `/swarm` / `/interrogate`（S11、S16、S26、S27）。注意 `/swarm` 在报告里更多是"被解释"而不是"被用"，没有找到一条"我跑了 /swarm 拿到什么结果"的第三方原文

**一个反常现象**：官方文档说 `/swarm` 产出一份 PASS/ISSUES/BLOCKED 汇总，但 GitHub #864 里实测的 8 个 delegate，凡是要 spawn 的步骤（architect / interrogate / swarm）全部被 mark `skip`，理由是"我的 brief 说不要 spawn"——而这些 skip 没人发现（S21）。

---

## ② 被反复提到的"最优做法" Top 10

按"不同来源提及次数"排序。**口径：一个独立 URL 记 1 次，同一 URL 内多个发言人只算 1 次。**

这个口径会压低 S11（一个 r/cursor 帖子里有 5 个不同发言者）的权重；若改按"独立发言人"计，第 5、6 名会换位。我选 URL 口径，因为 URL 可复查、账号名不可控（同名/小号/删号）。下面每条给的是编号个数，你可以按自己的口径重算。

**1. 给目标 + 可判定的完成条件，绝不在 prompt 里点名 skill（6 源：S03、S04、S11、S26、S29、S16）**
手写 skill 顺序会打乱 playbook 已经排好的顺序。author 自己的坑清单第 1 条就是这个，第三方复述最多。
**2. 先让 agent 能自证，再谈并行（6 源：S02、S11、S16、S27、S29、S19）**
S16 说得最狠：「It assumes you can verify. "Verify on the real surface" needs a surface an agent can drive.」S02 把 verification skill 直接叫"critical infrastructure"。
**3. 小活别开 poteto-mode（6 源：S04、S16、S24、S25、S27、S29）**
S24 的说法：「If you're making small design changes or working on the front-end UI, you probably don't need to be using this.」这条是所有"它值不值"讨论的收敛点。
**4. 要证据，不要自我汇报：贴真实输出 / 修前修后 / 录屏（6 源：S16、S25、S11、S02、S26、S29）**
S25 是唯一带对照实验的：同一个分页 bug，pstack 那版多出「修前 20 of 23 / 修后 23 of 23」的原始输出、一个失败测试单独 commit；普通版两句话"修好了"。
**5. 主动压预算：关掉 xhigh、缩短评审团、实现层换成便宜模型（5 源：S03、S11、S29、S27、S26）**
S11 的具体做法：「never to use extra high reasoning, and always to use Composer unless the task requires higher reasoning」；S29 转述作者本人说 verifier 数量"可以从十个减到一个"。
**6. 一套端到端工作流只装一个，混装会打架（4 源：S11、S15、S26、S17）**
S11：「his set of skills is also another end-to-end workflow that could conflict with PStack」；S15 更进一步——「these stacks are fundamentally distilled from their parents daily habits, but that means it isn't personalized to me」。
**7. 反复犯的错用 `/correct` 落成 lint / 类型 / 测试，而不是再纠正一次（4 源：S16、S19、S29、S26）**
S16 把它排第一：「The skill I think a team should steal first is not poteto mode. It's `/correct`.」这条同时是"最不依赖 Cursor 的部分"，对 pstack-any 最有参考价值。
**8. 非 Cursor harness 必须显式补读原则文件 / 走映射表（4 源：S20、S21、S23、S19）**
不是偏好，是硬需求：不显式要求，agent 就不读（下节详述）。
**9. 执行隔离：一任务一 worktree，或直接上 cloud agent（3 源：S11、S13、S02）**
但注意⑤的漂移：作者本人已经从"worktree"改口成"别用 worktree，上 cloud agents"（S02）。采纳时取结论（隔离）而非取具体手段。
**10. 先让它复述问题，不要一上来给你猜的原因（3 源：S26、S29、S19）**
S26 转述 guide：「don't open with your theory of the cause, because the agent will search only where you point.」

> 只被单一来源提到、因此不进 Top 10 的：`/arena` 与 `/swarm` 分工别搞混（S26 单源）、`new task` 换任务要加一句（仅官方指南）、用 Opt+Enter 把 skill 钉成 Custom Mode（S02 单源，且 Cursor 专有）。

---

## ③ 问题与失败模式

**1. 成本：唯一被所有来源一致确认的代价（S01、S11、S16、S17、S24、S25、S29）**
- 作者自己在文章末尾写的：「using multiple agents, especially frontier ones, use a lot of expensive tokens.」（S01）
- 第三方抱怨：「i've been trying to use it but my included usage goes to 80% right away. Maybe i set it up wrong.」（S11，u/Legal-Combination-44）
- 两个带数字的实测**方向一致**，都可归为"约 2 倍"，但**量级未定**：S24 是同一项目 30 分钟 → 1 小时（对照为 Fable 5.1 无 skills）；S25 是同一 bug 21 秒 / $0.21 → 30 秒 / $0.39（Claude Code 对照）。两者项目不同、harness 不同、模型不同，各只跑一次（n=1），**只能当方向证据，不能合并成"2 倍"这个基准数字**。
- 反常的是：S17 认为这个成本花得值（"我不打算反驳"），但 S16 把它列成三条 friction 之一，措辞是 "Budget for it"——同一事实，评价相反。

**2. harness 差异：不是体验问题，是功能静默缺失（S20、S21、S22、S23、S19、S25）**
这是整份报告里最硬的一组证据，全部是 open 的 GitHub issue，且我在本机 0.15.51 上核对过原文：
- **原则层根本没被读**。S20 审计 4 个 Claude Code 会话、18 次 `/pstack:poteto-mode`（0.15.25 / 0.15.27，Opus 5.5）：读 `principle-*/SKILL.md` **0 次**、读 playbook **0 次**；其中一个会话照样在回复里引用原则，另外三个一条都不提。用户感受是"poteto-mode 有时遵守原则有时不遵守"。
- 本机可验证成因：24 个 `principle-*` 全部 `disable-model-invocation: true`，Skill 工具会拒绝加载，唯一路径是 `Read` 具体路径；而 `skills/poteto-mode/SKILL.md:15` 只写了"只引用你本次读过的原则"，没把"去读"写成一个步骤。→ **规则写的是"引用资格"，不是"动作"**。注意 S20 引用的行号（line 11 / 17）是 0.15.25 的，本机 0.15.51 已移位到 line 15/33，但措辞没变。
- **"读过才准引用"这条规则反而制造了最优作弊路径**：S21 原话——"'Cite only principles whose leaf SKILL.md you read this session' makes 'read none, cite none' the cheapest compliant path."
- **todo list 这个"防跳过"机制在 Claude Code 直接不存在**：S21 实测 8 个 delegate 的工具表里没有 `TodoWrite`，不是 agent 选择不用，是工具不在。
- **有一步是硬报错级的跑不了**：`SKILL.md:24` 要求提交前跑 `cursor-team-kit` 的 `/deslop`，但该插件不在 Claude marketplace，Claude 侧装不上（S22；本机 line 24-25 同样写着 `cursor-team-kit`）。
- 官方立场是"跳过并写一行 note"（S27 转述 guide），社区立场是"这需要一张正经映射表"（S23，约 70 个文件）。

**3. 误用（S07、S11、S15、S24、S25、S26）**
- **空仓库用不动**：「I still struggle trying to use pstack in a completely empty repo but I love it for brownfield work.」作者回复只有一句「yeah i never use plan mode」（S07）——**这个问题没有被回答**。这是唯一一条作者与用户直接对话且没解决的记录。
- **被当成 vibe coding 加速器**：「It's built for hands off, let the agent do it vibe coding, not real engineering.」（S11，u/ralphyb0b）——与设计意图完全相反，但确实有人这么用并且觉得"配合 Projects 还不错"。
- **装全套**：Theo 的话被 S26 引用——「If you just blindly copy my exact setup, it's like paying a bunch of money for a code template.」
- **命令记不住**：S10「My biggest issue with poteto mode is... i don't remember which command to use when!」——作者当天回答"cooking something up to make this better"，随后出了 `/poteto-help`。**这是唯一一条"用户抱怨 → 作者当场上新功能"的闭环证据**。
- **入口不稳定**：S25 记录，装了 pstack 但不在 prompt 前加 `/poteto-mode` 就什么都不会变（该视频的整个标题就是这个）。

**4. 有人试了放弃（S11、S15、S17、S24、S26）**
- 最直接的一句：「most people I've seen get hyped about pstack seem to stop using it after the first week because the workflow friction doesn't match how they actually code.」（S11，u/EzoLabsInc）
- 其次是"用不上"而不是"不好用"：S15「i know that i'm not using the majority of their capabilities」。
- 第三是"降级保留"而不是全弃：S17 保留深挖/对抗评审/真实证据，小改动换更轻的循环；S24 明确"小 UI 改动不用"。
- **我没有找到任何一条"我用了一周，明确说它让我的代码变差了"的报告。** 放弃的原因集中在摩擦和成本，不在结果质量。

**5. 建议本身会过期（S05、S06、S09、S19、S20）**
- 作者 2026-11-03 自己推翻了一部分设计：「i now consider adversarial reviews mostly a waste of tokens」，并说已经把 `/interrogate` 的使用改少（S05）。而 0.15.51 的 `SKILL.md:22` 仍然把"有争议的设计 → **interrogate**"写成非协商项——**上游文件还没跟上作者的说法**。
- 同类：S06 说瘦身 10% "no loss in behavior" 但没给评测方法；S09 直接警告 feature map 这类文档过期后会误导 agent。
- 对本项目的含义：**照抄 skill 文本会抄到已废弃的做法**，要抄的是判断规则，不是文件。

---

## ④ 证据强度说明

**分三级，不要混用。**

**强（可复核、有原始记录、我直接打开过）**
- GitHub Issues S20 / S21 / S22 / S23：作者、日期、版本、审计方法、行号都在 issue 正文里，且我在本机 0.15.51 上核对到同样的原文（`SKILL.md:15` 的引用规则、`:24-25` 的 `cursor-team-kit` 依赖、59/60 的 `disable-model-invocation`）。**这是唯一一组"别人测过 + 我能本地复现前提"的证据。** 局限：都是 open issue，没有维护者确认，且都在非 Cursor harness 上测。
- X 原文 S01–S10：都是推文正文，我通过 nitter / threadnavigator 拿到了完整文本与 UTC 时间戳，不是搜索摘要。

**中（第一手、但 n=1 或作者自述）**
- S16、S17、S18、S19：真人真项目、版本和时间都写清楚了，但样本都不超过一个 bug fix + 几个 feature（S16 自己承认「It is not proof」，S18 是两天约 12 个 PR）。
- S24、S25：唯一两个带对照数字的实测，方向一致（约 2 倍成本），但各是一个 bug、一个人、一次跑。**可以当方向证据，不能当基准数字用。**
- S11、S12、S13、S15：Reddit/HN 的第一手陈述。S11 信息量最大但也最杂——同一个人（u/explorioapp）既是最强推荐者，又是"给了 coordinator 自动 merge 权限"的人，**他的正面评价要按推广口径打折**；而贴内反对他的 EzoLabsInc、ralphyb0b、Legal-Combination-44 三条恰恰是最有价值的部分。

**弱（只是读文档、自己声明没测）**
- S26 明说「We did not measure outcomes before and after」；S27 明说「产能、质量数字都是作者自述」；S28 同为二手分析。
- 还有一批 SEO/聚合站（toolsiftly、wellnessavenues、claudeskills.xyz、agentskillsdir、ttqq.dev）在页面上直接写"Not tested by us / 未测试"。**我没有把它们的任何判断当证据用**，只用了它们暴露出的"数字混乱"这一事实。
- S26 这类聚合页有价值的地方不是观点，是它把正反都连到原文并标注了"基于较早版本"——我借它找到了 Theo、Rob Shocks、Matt Pocock 三条本来抓不到的一手材料，然后回到原始链接核对。

**数字漂移（重要，直接影响任何"抄哪个版本"的决定）**
- PR 数：同一作者在不同时间说过 1,000 / 2,000 / 2,500 / 3,000；S28 已标注这些全是作者自述，S16 进一步指出她没给 revert rate 的基线。→ **本报告不引用任何一个 PR 数作为效果证据。**
- skill 数：不同来源写 45 / 51 / 53 / 54 / 58 / 60；**本机实测 0.15.51 = 60 个 SKILL.md**（其中 24 个 principle、22 个 playbook）。差异是版本造成的，不是谁错。
- 归属漂移：有中文/韩文二手材料把她写成「SpaceX 首席工程师」，Reddit 上出现「Laura Tan」「now a Principal Engineer at SpaceX」。→ 二手转述至少有 3 处不准确，**二手数字一律不采信**。

**明确的缺口（不用猜补）**
1. **"模型不够强时会失效"没有直接证据。** 我找到的全是间接的：默认预算就是 Opus 5.5 + xhigh（S27）；S20 用 Opus 5.5 仍漏读原则；S11 有人为了省钱不用强模型，随即自己怀疑「I don't use High fast models that can probably output better without a clear plan」。**没有一条"换小模型后 pstack 明显变差"的对照报告。** 这是一个空缺，不要用推测填。
2. **没有 /swarm 的真实使用回报。** 全是被解释、被 skip、被写进文档，没有"我跑完 /swarm 拿到了什么"。
3. **没有团队/多人协作场景的长期报告。** 只有单人、几天量级。
4. **x.com 正文抓取受限，各条 X 证据的实际取法不同，不能一律当"原文"：**
   - 读到正文（镜像全文页）：S01、S02（threadnavigator）、S07、S10（nitter，含对方推文与作者回复）、S06（镜像页展示全文）。
   - 只核到时间戳 + 搜索片段（**snippet only**）：S03、S04。引用其措辞时应视为片段，不要当作逐字全文。
   - **由第三方转引并给出原推链接，我未直连 X 核对**：S05（aliirz 逐字引出并链到 `status/2117437607940681849`）、S08、S09（非官方中文站逐字引出并链原推）。这三条我按"转引"处理，可信度低于前两组。
   - 反例说明为什么值得较真：S10 我先只有搜索片段，后来在 nitter 页上核到了完整对话（含作者当天回应「cooking something up to make this better」），才敢把它写成"抱怨→上线"闭环。没核到的那几条就不这么写。

---

### 一句话结论
**pstack 被验证有效的部分不是那 60 个 skill，而是三条规则：先能自证、只给目标不给步骤、错了落成检查。这三条在 Cursor 里靠"agent 会自己读文件"成立；一旦离开 Cursor，读文件这一步就没了，第 2、3 条会静默失效而报告照旧（S20、S21）。所以 pstack-any 要抄的是那三条规则和"如何强制它被执行"，不是那套 markdown 文件。**
