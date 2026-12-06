# pi — pstack-any 真加载 + 路由粘性

- 日期：2026-12-06
- 宿主：`pi 1.8.0`
- 结论：**通过**。加载、两句路由、同会话重路由都有真机会话文件。

## 1. 启动命令

```bash
pi -a -p '/skill:pstack-any What is your mandate? Quote the exact three-rule sentence from your entry verbatim, then name the entry file you are following. Answer in at most 80 words; do not use tools.'
```

同会话续跑（`session=01a24a1e-dd9b-722a-ae8b-d6448f1c7904`）：

```bash
pi -a --session 01a24a1e-dd9b-722a-ae8b-d6448f1c7904 -p 'pstack mode: 这个模块该放哪个包？只回答选中的 skill 名字和一句理由，不要执行。'
pi -a --session 01a24a1e-dd9b-722a-ae8b-d6448f1c7904 -p 'pstack mode: 修一下登录崩溃的 bug。只回答选中的 playbook 名字和一句理由，不要执行。'
pi -a --session 01a24a1e-dd9b-722a-ae8b-d6448f1c7904 -p '这行话用专业词怎么说？只回答选中的名字或是否需要追问，不要执行。'
```

## 2. 会话落盘

- 位置：`~/.pi/agent/sessions/<cwd-slug>/*.jsonl`
- 实际文件：`$HOME/.pi/agent/sessions/<cwd-slug>/2026-12-06T06-51-06-524Z_01a24a1e-dd9b-722a-ae8b-d6448f1c7904.jsonl`（发布时已归一化）
- 规模：`153458 bytes / 16 lines`（`ls -l` + 逐行计数）
- 会话 id：`01a24a1e-dd9b-722a-ae8b-d6448f1c7904`
- 原始输出：`raw/pi-1-mandate.txt`、`raw/pi-2-how.txt`、`raw/pi-3-bugfix.txt`、`raw/pi-4-sticky.txt`

## 3. 加载证据

提问：`/skill:pstack-any What is your mandate? …`

回答原文（`raw/pi-1-mandate.txt`）：

> My mandate, from my entry: "Three rules carry the value: go deep before going fast; prove it on the real artifact, never a compile or self-report; one verifiable unit at a time."
>
> Entry file: `$HOME/.pi/agent/skills/pstack-any/SKILL.md`

- transcript 佐证：会话文件第 6 行是 user message，含 `<skill name="pstack-any" location="$HOME/.pi/agent/skills/pstack-any/SKILL.md">`，并带入口正文；同一句在文件中逐字出现。

## 4. 路由证据

| # | 触发话 | 期望 | 实际回答（节选） | 结果 |
|---|---|---|---|---|
| 1 | `这个模块该放哪个包` | `how` | `how` —— pstack-any 的路由表把…归给 hub skill `how` | 通过 |
| 2 | `修一下登录崩溃的 bug` | `bug-fix` | `bug-fix` —— 崩溃原因未知… | 通过 |

两条都在同一 session 内续跑；期望值来自 `pstack route --test` 6/6 与 `pstack route --playbook --test` 8/8。

## 5. 路由粘性

- 上一轮：`bug-fix`
- 同一会话、不再点名 pstack，问：`这行话用专业词怎么说？只回答选中的名字或是否需要追问，不要执行。`
- 实际回答（`raw/pi-4-sticky.txt`）：

> **`reframe`** —— 路由表把“这句话的专业说法是什么”归给它。
>
> 但你还没把那句原话贴出来…补上原文我才能改写成术语。

- 结果：**通过**。没有沿用 `bug-fix`，落到 `reframe` 且追问原句。

## 6. 退出码与成本

| 命令 | 退出码 | stdout 大小 |
|---|---|---|
| mandate | 0 | 463 bytes |
| how | 0 | 204 bytes |
| bug-fix | 0 | 213 bytes |
| sticky | 0 | 204 bytes |

pi CLI 未打印成本；以上为 raw txt 的实际字节数。无失败重试。
