# 证据模型：怎么采、怎么排、什么时候不许下结论

`scripts/evidence.mjs` 是这套规则的实现。改规则先改这份文件，再改代码。

## 1. 三类来源

| 类 | 例子 | 默认权威度 | 能进 strong |
|---|---|---|---|
| 一手实操 | 自己跑了任务、贴了命令和输出 | 0.75–0.85 | 能 |
| 作者自述 | 项目作者报自己的数字 | 1.00（身份），但标 `self-reported` | 能，必须标注 |
| 转述/评测 | 博客汇总、视频解说、聚合页 | 0.50–0.75 | 需要第二个独立来源 |

权威度写死在 `data/sources.json` 的 `authors.<handle>.weight`。没登记的一律 0.5，不要因为作者有名就临时调高。

## 2. 采集

```bash
# 单账号时间线（匿名 syndication 端点，不需要 token）
X_PROXY=http://127.0.0.1:7897 node scripts/evidence.mjs fetch-user poteto --filter pstack

# 单条帖子（从任意 web search 拿到 URL 后逐条抓）
node scripts/evidence.mjs fetch-url https://x.com/poteto/status/2058975157503570132

# 其它渠道（Reddit / HN / 博客 / GitHub Issue / YouTube）先落 JSONL 再导入
node scripts/evidence.mjs ingest data/inbox.jsonl

node scripts/evidence.mjs score --topic pstack
node scripts/evidence.mjs report --topic pstack
```

### 覆盖边界（必须写进任何引用这份证据的报告）

- X 已关闭匿名全文搜索。采集是**账号时间线 + 单条帖子**，不是全站搜索。
- 代理出口 IP 会被限流（429）。抓到就等几分钟，或用 `--cached` 复用 `data/raw/<handle>.json`。
- 受保护账号、已删除帖子、时间线窗口外的帖子不在库里。**缺席 ≠ 不存在**。
- syndication 返回的是该账号的「精选窗口」，不是完整归档。

## 3. 打分

```
score = 0.30·corroboration + 0.22·specificity + 0.18·authority
      + 0.10·reach + 0.12·outcome + 0.08·recency
```

| 项 | 怎么算 | 注意 |
|---|---|---|
| corroboration | 独立作者在同一论点上的 token 重合（jaccard ≥ 0.12 或共享 ≥ 4 词） | 中文按 bigram 切；同一 URL 内多人只算一个作者 |
| specificity | 有数字 0.4 / 有命令或路径 0.3 / 有单位或倍数 0.3，上限 1 | 「更快了」= 0 分，「21s→30s」= 满分 |
| authority | `data/sources.json` 的权重 | 作者本人 1.0，但自述仍要标 |
| reach | `log10(1+likes+2·reposts)/4` | **没采到互动数按 0.3 中性计**，不是 0 |
| outcome | works/failed/shipped/reduced/实测/提升 等结果词，2 次封顶 | 只描述工具不给结果的拿不到分 |
| recency | 180 天半衰期 | 版本相关结论过期降权，不删 |

## 4. 强度

- `strong` = score ≥ 62 **且** ≥1 个独立作者佐证。
- `moderate` = 38–61。**是线索，不是结论。**
- `weak` < 38。只进「待验证」。

改任何 playbook 或默认行为前，至少一条 `strong` 或两条 `moderate` 指向同一结论。

## 5. 禁止

1. 不许把一条帖子当结论。帖子是观察，不是证据。
2. 不许把两个不同项目的数字合并成一个倍数（见 `best-practices.md` A5）。
3. 不许把作者自述和第三方实测混排在同一列。
4. 不许写「社区普遍认为」而不给 URL 数量。
5. 不许用点赞数代替质量判断；reach 权重只有 0.10。

## 6. 更新节奏

- 每季度跑一次 `fetch-user` + `report`，看有没有新 `strong`。
- 上游发新版时重跑，旧结论可能失效。
- 台账 `references/evidence/x-<topic>.md` 由脚本生成，不要手改。
