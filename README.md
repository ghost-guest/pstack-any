# pstack-any

把 [pstack](https://github.com/cursor/plugins/tree/main/pstack) 提炼成一个**任何 agent 都能装**的工具：路由到 22 个 playbook，从 X 拉真实使用反馈并排序，把任务拆成可并行的多 agent brief，最后用证据门卡住「没跑过就说完成」。

不是把 60 个 skill 搬过来。搬的是判断规则，加上让规则能自动生效的检查。

---

## 它解决什么

原版 pstack 是给 Cursor 写的。离开 Cursor 会遇到四个问题，都有公开证据（见 `research/x-field-report.md`）：

1. **Cursor 专有面不存在**：`Task` 参数、模型 slug、`/loop`、routines。社区为此写了约 70 个文件做适配。
2. **skill 不读就不生效**：「只引用你读过的原则」催生最省力的合规路径——什么都不读。审计 18 次实际运行，读 playbook 0 次。
3. **跳过的步骤没人发现**：需要 spawn 而当前执行者不能 spawn 时，整步被标 `skip` 然后消失。
4. **多 agent 一并行就翻车**：没有可驱动的验证面时，并行只是把返工放大 N 倍。

这个包对每条都给了机制，不是纪律口号。

---

## 三件能力

### 1. 路由：任务 → 一个 playbook

```bash
cd skills/pstack-any
node scripts/route.mjs "登录超时 30s 降到 10s"
# {"playbook":"perf-issue","confidence":"high","reason":"matched 超时, 10s"}
```

22 个 playbook、24 条原则、18 条路由用例。任务不匹配时输出 `figure-it-out` 并说明原因，不静默选一个错的。

### 2. 证据：从 X 拉真实使用反馈并排序

```bash
X_PROXY=http://127.0.0.1:7897 node scripts/evidence.mjs fetch-user poteto --filter pstack
node scripts/evidence.mjs fetch-url https://x.com/poteto/status/2058975157503570132
node scripts/evidence.mjs ingest data/inbox.jsonl
node scripts/evidence.mjs report                 # 写 references/evidence/x-all.md
node scripts/evidence.mjs best --topic pstack -n 5
```

打分：`0.30·独立佐证 + 0.22·具体性 + 0.18·作者权威 + 0.10·触达 + 0.12·结果 + 0.08·时效`。

`strong` = ≥62 分 **且** 至少一个独立来源佐证；其余都是线索。缺互动数按中性计——没测过 ≠ 没人看。

已采 29 条来源（X / Reddit / HN / 博客 / YouTube / GitHub Issue），结论写成 `references/best-practices.md`。

### 3. 多 agent：先出 brief，再让 harness 起

```bash
node scripts/orchestrate.mjs --mode swarm --task "..." --n 4 --slices "a|b|c|d" --harness alma --out plan.json
node scripts/orchestrate.mjs --mode arena --task "..." --n 3
node scripts/orchestrate.mjs --mode interrogate --task "..." --n 4
node scripts/evidence-gate.mjs --plan plan.json --evidence runs.json
```

| 模式 | 形态 | 什么时候用 |
| --- | --- | --- |
| `swarm` | N 个 worker，各一片 | 可切分的并行覆盖 |
| `arena` | N 个候选 + 交叉裁判 | 选错形状会毒化整个产物 |
| `interrogate` | N 个对抗者，只留能证明的发现 | 看起来对了，想让它被打穿 |
| `verify` | 一个独立验证者 | 说「完成」之前 |

`evidence-gate` 拒绝任何缺少「命令 / 退出码 / 输出摘录 / 产物路径」的运行。缺一个角色 = 缺口，不是通过。

### 4. 还有三件不是文档、是能跑的检查

| 命令 | 作用 |
| --- | --- |
| `node scripts/preflight.mjs --port 8787` | 端口占用、harness CLI、headless 模型陷阱（实测坑） |
| `node scripts/browser-check.mjs --url <u> --expr "window.__game" --key Space --grow bullets` | 真浏览器跑一遍：采样、按键、断言字段增长、控制台报错即失败 |
| `node scripts/selfcheck.mjs` | 30 项包完整性检查 |

`references/field-lessons.md` 记录了这些检查为什么存在——每条都是真跑时踩出来的。

---

## 快速开始

```bash
cd skills/pstack-any

node scripts/preflight.mjs          # 先体检
node scripts/selfcheck.mjs          # 30/30 才算装好
node scripts/route.mjs --test       # 18/18
node scripts/evidence.mjs stats     # 29 条证据
```

装进 agent（在包根跑）：

```bash
node skills/pstack-any/scripts/install.mjs                 # 预览
node skills/pstack-any/scripts/install.mjs --yes           # 建链接
node skills/pstack-any/scripts/install.mjs --force --yes   # 替换旧链接
```

装完**必须开新会话**：多数 harness 只在启动时扫描 skills。

---

## 适配矩阵

| Harness | 装在哪 | 触发 |
| --- | --- | --- |
| Claude Code | `~/.claude/skills/pstack-any` | `/pstack-any` |
| Codex | `~/.codex/skills/pstack-any` | `$pstack-any` |
| pi | `~/.pi/agent/skills/pstack-any` | `/skill:pstack-any` |
| eta | `~/.agents/skills/pstack-any` | `use pstack-any:` |
| Alma | `~/.config/alma/skills/pstack-any` | `use pstack-any:` |
| CodeBuddy | `~/.codebuddy/skills/pstack-any` | `use pstack-any:` |
| opencode | `~/.config/opencode/skill/pstack-any` | `use pstack-any:` |

每家一份适配页在 `skills/pstack-any/adapters/`。

---

## 从 29 条现场证据里收敛出的 5 条

完整 20 条在 `skills/pstack-any/references/best-practices.md`，每条带证据编号和强度。

1. **给目标 + 可判定的完成条件，别在 prompt 里点名子技能。**（6 源，强）
2. **先能自证，再谈并行。** 没有可驱动的验证面之前不允许多 worker。（6 源，强）
3. **要证据，不要自我汇报。** 命令 + 退出码 + 输出摘录 + 产物路径。（6 源，强）
4. **小活别开重流程。** 两个独立对照实验都是约 2 倍成本，方向一致、量级未定。（6 源，强）
5. **反复犯的错落成 lint / 类型 / 测试，不要落成文档。** 文档排最后，因为跳过它不会失败。（4 源，强）

---

## 目录

```
skills/pstack-any/            可安装的 skill 本体（自包含）
  SKILL.md                    入口：五步路由 + 证据门 + 多 agent（约 1100 词）
  worker.md                   每个子代理的开场规则
  references/                 22 playbook / 24 原则 / 最优方式 / 证据模型 / 实战教训
  references/evidence/        生成的证据台账（29 条全量）
  scripts/                    route / evidence / orchestrate / gate / preflight / browser-check / install / selfcheck
  agents/                     scout / builder / verifier / judge
  adapters/                   8 家 harness 的工具映射
  data/                       29 条证据原始数据
skills/how|why|teach|...      六个别名 skill（理解与对齐）
bin/pstack                    包级 CLI：install / sync / status / doctor / verify / route
research/                     29 条来源的现场报告与 tsv
templates/                    验证 skill 模板
examples/                     两次真实测试的产物（three.js / 坦克大战）
```

---

## 验收

```bash
cd skills/pstack-any
node scripts/selfcheck.mjs      # 期望 30/30
node scripts/route.mjs --test   # 期望 18/18
node scripts/preflight.mjs      # 0 fail
node scripts/evidence.mjs best --topic pstack -n 3
```

---

## 边界（写在前面，别踩）

- **X 全文搜索已关闭。** 采集是「账号时间线 + 单条帖子」。代理出口 IP 会 429，需要等或用 `--cached`。
- **上游会漂移。** 本包对齐 pstack 0.15.51（commit `ab87fbc`）。第三方实测多数跑在 0.15.25–0.15.46。
- **`arena` 的裁判不是自动降维打击。** 同厂商互评会趋同，`judge` 要求换厂商；做不到就写进报告。
- **不替你改代码。** 这是流程与证据工具，不含业务逻辑。

## 版本

`2.0.0` — 在 1.0（22 playbook + 24 原则 + 6 家适配）上加了：X 证据管道、多 agent 编排器、证据门、preflight、browser-check、实战教训台账、8 家适配。

License: MIT（同上游）。上游作者 Lauren Tan。
