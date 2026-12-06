# pstack-any 施工规格

Executor 唯一依据。结论来自本机实现或官方文档，来源见每节末。本任务只写文件，不安装、不改 `.plugins/pstack/` 与 hub 根已有内容。

---

## 0. 交付物与硬边界

| 路径 | 作用 | 是否可执行 |
| --- | --- | --- |
| `.plugins/pstack-any/SPEC.md` | 本文件，契约与安装路径 | 文档 |
| `.plugins/pstack-any/skills/pstack-any/SKILL.md` | 唯一入口 skill | 加载 |
| `.plugins/pstack-any/skills/pstack-any/references/playbooks.md` | 22 个 playbook | 按需读 |
| `.plugins/pstack-any/skills/pstack-any/references/principles.md` | 24 条原则 | 按需读 |
| `.plugins/pstack-any/adapters/{claude,codex,pi,eta,codebuddy,opencode}.md` | 六家适配页 | 按需读 |

硬边界：

- 不复制 pstack 的 60 个 skill。只用 1 个入口 skill 加 2 个 reference 文件。
- 不改 `.plugins/pstack/`。不改 hub 根已有 316 个 skill 的任何文件。
- 不执行 `skillhub add/import/link`，不建 hub 根新目录。安装动作留给用户在验收后执行（第 4 节）。
- `references/` 里不放脚本、不放二进制、不放大段原文。只放可执行的判断与步骤。

---

## 1. frontmatter 契约

### 1.1 六家各自认哪些字段

| Harness | skill 目录 | 接受的 frontmatter 字段 | 未知字段后果 |
| --- | --- | --- | --- |
| Claude Code 2.1.318 | `~/.claude/skills` | `name`, `description`, `allowed-tools`, `disable-model-invocation`, `user-invocable`, `argument-hint`, `license`, `metadata`，另有 `when_to_use`、`dependencies` 等 | 未验证；未见严格拒绝未知键的校验，按忽略处理 |
| Codex 0.171.0 | `~/.codex/skills`（`$CODEX_HOME/skills`） | 仅 `name`, `description`, `license`, `allowed-tools`, `metadata` | **整份 SKILL.md 判为 invalid，skill 不加载** |
| pi 1.8.0 | `~/.pi/agent/skills`，也扫 `~/.agents/skills` | Agent Skills 规范：`name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`（解析但忽略）, `disable-model-invocation` | 警告，多数情况仍加载 |
| eta / Alma | `~/.agents/skills`，也扫 `~/.claude/skills`、`.alma/skills` | `name`, `description`, `license`, `allowed-tools`, `always-inject`, `metadata` | 忽略未知键 |
| CodeBuddy | `~/.codebuddy/skills` | 本机无 binary、无文档，**未验证**。按最保守子集：`name`, `description` | 未知，按会被忽略处理 |
| opencode 1.19.6 | `~/.config/opencode/skill`（本机实测；官方 V2 文档写 `skills` 复数） | `name`, `description`, `metadata.opencode/autoinvoke`, `disable-model-invocation`, `license`, `compatibility`（后两个接受但不解释） | 未知键忽略 |

### 1.2 `disable-model-invocation` 的语义差异

| Harness | `true` 的实际效果 | 显式调用方式 |
| --- | --- | --- |
| Claude Code | 模型不能自动选它；`/pstack-any` 仍可用 | `/pstack-any` |
| Codex | **不是 frontmatter 字段**。写了会让整份 skill invalid。要同样效果，在该 skill 目录放 `agents/openai.yaml`：`policy:\n  allow_implicit_invocation: false` | `$pstack-any`，或提示词里写 `use pstack-any` |
| pi | 只能走命令，自动路由看不到它 | `/skill:pstack-any` |
| eta / Alma | 不支持。没有等价开关；`always-inject: true` 是相反效果，禁止使用 | 提示词点名 `pstack-any` |
| CodeBuddy | 未验证。按不支持处理 | 提示词点名 |
| opencode | 等价 `metadata.opencode/autoinvoke: false`；两者同时出现时 `opencode/autoinvoke` 优先。它只移出模型可选列表，按 ID 仍可加载 | skill 工具传 ID `pstack-any`，或提示词点名 |

### 1.3 本包的决定

共享的 `SKILL.md` 只写两个字段：

```yaml
---
name: pstack-any
description: <一句话，含 "Use only when the user names pstack-any or asks for pstack mode">
---
```

理由：Codex 会把 `disable-model-invocation` 判为未知键并拒绝整份 skill；一个文件要同时链进六家，就只能用六家交集的字段。代价是 Claude / pi / opencode 无法强制「只能点名触发」，用 description 里的显式约束语降低误触发概率。

如果用户只在 Claude / pi / opencode 使用，可自行在**本地副本**追加 `disable-model-invocation: true`。不要改 hub 里的共享副本，否则六家共用同一文件。

字段证据：

- Claude：`claude` 2.1.318 binary 含 `disable-model-invocation`、`user-invocable`、`argument-hint` 解析串。
- Codex：binary 内校验器 `allowed_properties = {"name","description","license","allowed-tools","metadata"}`；另有 `Skipped loading N skill(s) due to invalid SKILL.md files.`；skill 文档串写明 `$skill-name` 与 `allow_implicit_invocation: false`。
- pi：`docs/skills.md` 的 portable frontmatter 表与 `disable-model-invocation` 说明。
- Alma：`alma-server/lib/server.mjs` 的 `parseSkillMd` 读取 `name/description/license/allowed-tools/always-inject/metadata`；未出现 `disable-model-invocation`。
- opencode：官方 `https://opencode.ai/docs/skills/` 的 Frontmatter 段；本机 `opencode debug skill` 输出含 `~/.config/opencode/skill/<name>/SKILL.md`。
- CodeBuddy：只有 `~/.codebuddy/skills` 目录，`command -v codebuddy` 为空，无本地文档，故标未验证。

---

## 2. 工具名回退表

读法：每格先写该 harness 的原生做法；没有原生工具时以 `降级:` 开头，写必须怎么做。降级不是失败，按降级做完并在回复里一行说明即可。

| 中性命概念（pstack 原文名） | Claude Code | Codex | pi | eta / Alma | CodeBuddy | opencode |
| --- | --- | --- | --- | --- | --- | --- |
| 起子代理（`Task`） | `Agent` | `spawn_agent` | `subagent({agent,task})` | `Task` | `Task`，无则 `降级:` 主线程顺序做 | `task` |
| 问用户（`AskQuestion`） | `AskUserQuestion` | `降级:` 普通文字提问；交互端可能渲染成 `request_user_input`，不要依赖 | `ask_user_question` | `AskUserQuestion` | `降级:` 普通文字提问 | `question` |
| todo 列表 | `TodoWrite` | `update_plan` | `todo` | `TodoWrite`，或 `todo` skill | `TodoWrite`，无则 `降级:` 回复里维护清单 | `todowrite`，无则 `降级:` 回复里维护清单 |
| 读文件（`Read`） | `Read` | `降级:` `exec_command` + `sed -n 'a,bp'` / `cat` | `read` | `Read` | `Read`，无则 `降级:` `Bash` + `cat` | `read` |
| 内容搜索（`Grep`） | `Grep` | `降级:` `exec_command` + `rg` | `grep` | `Grep`，无则 `降级:` `Bash` + `rg` | `Grep`，无则 `降级:` `Bash` + `rg` | `grep` |
| 文件名搜索（`Glob`） | `Glob` | `降级:` `exec_command` + `rg --files -g '<pat>'` | `find` | `Glob`，无则 `降级:` `Bash` + `rg --files` | `Glob`，无则 `降级:` `Bash` + `rg --files` | `glob` |
| 跑命令（`Bash`） | `Bash` | `exec_command`（别名 `shell_command`） | `bash` | `Bash` | `Bash` | `shell` |
| 只读子代理（`readonly: true`） | `subagent_type: "Explore"`，brief 再写 "do not edit files"，事后看 `git status` | `spawn_agent` + read-only sandbox，brief 写 "do not edit" | `subagent({tools:["read","grep","find","ls"]})` | `Task` + "do not edit" + 事后 `git status` | `降级:` 无只读子代理，主线程只读探查 | `task` 指定 explore agent；无则 brief 写 "do not edit" + `git status` |
| rules 文件（`~/.cursor/rules/*.mdc`） | `~/.claude/rules/*.md`，或项目 `CLAUDE.md` | `AGENTS.md`（全局 `~/.codex/AGENTS.md`，项目同名） | `AGENTS.md` | `AGENTS.md`，或 `~/.config/alma/USER.md` | `AGENTS.md` / `CLAUDE.md` | `AGENTS.md` |
| 定时循环（`/loop`） | `/loop`（内建命令） | `降级:` `launchd`/`cron` 定时跑 `codex exec '<prompt>'` | `降级:` `pi-subagents` 的 missions/schedules；或 `cron` | `降级:` `scheduler` skill，或 routine | `降级:` `cron` | `降级:` `cron` + `opencode run '<prompt>'` |
| 云 / 隔离工作区（`environment: "cloud"` / `cloud_base_branch`） | `Agent` 的 `isolation: "worktree"`，brief 里指定基线 commit | `降级:` `git worktree add` 后在该目录跑 `codex exec`；Codex Cloud 不等价 | `subagent({worktree:true})` | `降级:` `Bash` + `git worktree add` | `降级:` `Bash` + `git worktree add` | 内建 worktrees 工具；无则 `Bash` + `git worktree` |
| 按角色指定模型（`model:` slug） | `Agent` 传 `model` + `effort`；只认 `opus`/`sonnet`/`haiku`/`fable` | `spawn_agent` 传 `model` + `reasoning_effort`；拒绝的 slug 不要重试 | 用户/项目 settings 里的 model 配置 | 只有会话模型；无 per-spawn 覆盖就 `降级:` 用会话模型 | `降级:` 会话模型 | 每个 agent 的 config |
| 读会话记录（`agent-transcripts/`） | `~/.claude/projects/<slug>/*.jsonl` | `~/.codex/sessions/**/rollout-*.jsonl` | `~/.pi/agent/sessions/**/*.jsonl` | `~/.eta/sessions/<id>/journal.jsonl`，或 `alma thread export` | `降级:` 找不到就跳过，不猜路径 | `opencode export <sessionID>` / session store |

三条执行规则：

1. 工具不存在时不停下来问。写一行 `Skipped in <harness>: <step>.`，按降级列继续。
2. 永远不把被工具 schema 拒绝的字段或 model slug 再传一次。
3. 没有子代理的 harness 顺序执行，证据标准不降。

---

## 3. 单入口设计

### 3.1 路由算法（固定五步）

1. **复述目标**：一句话说清用户要的结果，和最小的可判定完成条件。缺完成条件就先补一个，再开工。
2. **选一个 playbook**：只按 `SKILL.md` 的路由表选一个。任务确实不匹配任何一条时，先走 `investigation` 界定范围，再重路由。
3. **读一个 section**：打开 `references/playbooks.md`，只读选中 playbook 的那一节；不整份读完再回来。
4. **抄进 todo**：把该节的步骤抄成 todo 项，再动第一个工具。没有 todo 工具就写进回复并每阶段更新。
5. **收尾**：按该节的完成判据验证，报证据。验证没过就继续，不宣布完成。

### 3.2 何时读哪个 reference

| 触发 | 读什么 | 不读什么 |
| --- | --- | --- |
| 任何时候，第一步 | `SKILL.md` 的路由表 | 不读 60 个 pstack skill 的 SKILL.md |
| 已选定 playbook | `references/playbooks.md` 的对应一节 | 不读其它 21 节 |
| 用户点名原则（如 "apply prove it works"） | `references/principles.md` 的对应一条 | 不读全表 |
| 同一 gate 连续失败两次、或要做架构取舍 | `references/principles.md` 的相关分组 | 不引入新文档 |
| 用户点名 `why` / `how` / `in-your-own-words` / `teach` / `reframe` / `sharpen` | hub 原件的 `SKILL.md` 绝对路径（见 `SKILL.md` 的“Understanding and alignment”表） | 不复制进本包，不转述 |
| 工具被拒、能力缺失、模型不支持 | `adapters/<harness>.md` 的对应一节 | 不改 playbook 步骤 |
| 需要 X / 社区证据（后续接入） | `references/evidence/<topic>.md`（尚未创建） | 不把帖子当结论；至少两个独立来源 |

### 3.3 与已装 poteto-mode 的关系：并存，不合并

- **点名优先**。用户写 `/poteto-mode` 或 `poteto mode`，由母本 `poteto-mode` 接管，它有自己的 22 个 playbook 与 60 skill 生态；`pstack-any` 不抢。
- 用户写 `/pstack-any`、`pstack mode`、或明确说「用 pstack-any」，由本 skill 接管。
- 两者都被自动路由命中时，**已装 poteto-mode 优先**，因为它的 playbook 更完整；`pstack-any` 只在用户点名、或该 harness 没有装 poteto-mode 时生效。
- 不把 `poteto-mode` 的文件内容抄进本包，也不在运行时读 `.plugins/pstack/`。两份文本会漂移，母本升级后本包无法跟随。
- 不在回复里劝用户二选一。并存成本只有一条 description；卸载由用户用 `./skillhub unlink poteto-mode <agent>` 决定。
- `pstack-any` 的定位是**跨 harness 的最小可移植入口**：给 pi / codebuddy 这类上下文窄、或没装 pstack 插件的环境用。完整能力仍在母本。

### 3.4 上下文预算

- 常驻上下文只有 `SKILL.md` 的 description（一条）与正文（≤900 词）。
- `playbooks.md` 只在选中后读一节；`principles.md` 只读一条或一组。
- 大批量输出（日志、trace、整棵目录）交给子代理，主线程只留摘要。没有子代理时用 `rg`/`head` 截断，并在回复里说明截断。
- 不把 22 个 playbook 全文塞进 `SKILL.md`。路由表只给一句话触发词。

---

## 4. 安装与升级路径

以下命令由用户在验收后执行。当前任务不执行。

### 4.1 首次安装（hub 根无同名目录时）

```bash
cd ~/Desktop/skillHUB
./skillhub add .plugins/pstack-any/skills/pstack-any claude codex pi agents codebuddy opencode
./skillhub list | grep '^pstack-any'
./skillhub doctor
```

`add` 的语义（源码 `cmd_add`）：要求源目录含 `SKILL.md`；`cp -R` 到 `$HUB/<basename>`，即 `pstack-any/`；再对每个 agent 执行 `ln -sfn`。目标已存在则直接报 `already in hub` 并退出，不覆盖。

### 4.2 升级（hub 根已有 `pstack-any`，本机当前就是这种状态）

```bash
cd ~/Desktop/skillHUB
mkdir -p .replaced
mv pstack-any ".replaced/pstack-any-$(date +%s)"
./skillhub add .plugins/pstack-any/skills/pstack-any claude codex pi agents codebuddy opencode
./skillhub relink
./skillhub doctor
```

`relink` 把六家现有符号链接重新指向本 hub，不新增链接。

### 4.3 整包部署（含可选 `pstack-pulse` / `pstack-verify`）

```bash
cd ~/Desktop/skillHUB
./skillhub import .plugins/pstack-any/skills --force claude codex pi agents codebuddy opencode
./skillhub relink
./skillhub doctor
```

`--force` 的语义：`rm -rf "$HUB/$s"` 后 `cp -R`，会覆盖 hub 副本。`import` 会安装 `skills/` 下**每一个**含 `SKILL.md` 的目录，所以只有确实要三个 skill 时才用。只要入口时用 4.2。

### 4.4 验收命令（必须全部通过）

```bash
cd ~/Desktop/skillHUB
test -f pstack-any/SKILL.md
test -f pstack-any/references/playbooks.md
test -f pstack-any/references/principles.md
grep -c '^## ' pstack-any/references/playbooks.md        # 期望 22
grep -c '^\*\*' pstack-any/references/principles.md      # 期望 24
for a in ~/.claude/skills ~/.codex/skills ~/.pi/agent/skills ~/.agents/skills ~/.codebuddy/skills ~/.config/opencode/skill; do test -L "$a/pstack-any" && echo "ok $a"; done
./skillhub doctor
opencode debug skill | grep -c 'pstack-any'              # opencode 至少 1
```

装完必须开新会话。六家都在启动时扫描 skills，当前会话不会热加载。

### 4.5 卸载

```bash
cd ~/Desktop/skillHUB
./skillhub unlink pstack-any claude codex pi agents codebuddy opencode
./skillhub doctor
```

hub 副本保留；确认所有链接都摘掉后再手动删除。

---

## 5. 每个文件的字数上限

| 文件 | 上限 | 计算方式 | 超限处理 |
| --- | --- | --- | --- |
| `SPEC.md` | 400 行 / 13000 字符 | `wc -l` / `wc -m` | 拆表、删解释，不删命令 |
| `skills/pstack-any/SKILL.md` | **900 英文词**（硬上限） | `wc -w` | 删例子，不删路由表与完成判据 |
| `SKILL.md` 的 description | 500 字符 | `python3 -c` 取长度 | 只留触发词与一句用途 |
| `references/playbooks.md` | 每个 playbook ≤120 英文词（≈200 汉字） | 按 `## ` 分节后逐节 `wc -w` | 步骤压成 3-5 条，删背景 |
| `references/principles.md` | 每条 ≤45 英文词 + 1 句纠偏话术 | 按 `**` 分条后统计 | 一句触发 + 一句改变，删例子 |
| `adapters/*.md` | 每份 ≤120 行 / 800 词 | `wc -l` / `wc -w` | 删重复的通用说明，指向 SPEC |
| 后续 `references/evidence/*.md` | 每份 ≤200 行 | `wc -l` | 结论上移，原始引用进附录 |

校验脚本（Executor 可直接跑）：

```bash
cd ~/Desktop/skillHUB/.plugins/pstack-any
wc -w skills/pstack-any/SKILL.md
grep -c '^## ' skills/pstack-any/references/playbooks.md        # 22
grep -c '^\*\*' skills/pstack-any/references/principles.md      # 24
for f in adapters/*.md; do echo "$(wc -l < "$f") $f"; done
```

---

## 6. 施工顺序（Executor 照此执行）

1. 写 `skills/pstack-any/references/playbooks.md`，22 节，标题集合必须等于 `.plugins/pstack/skills/poteto-mode/playbooks/` 下 22 个文件名去掉 `.md`。
2. 写 `skills/pstack-any/references/principles.md`，24 条，分组：Core 10 / Architecture 6 / Verification 5 / Delegation 2 / Meta 1。
3. 写 `skills/pstack-any/SKILL.md`：frontmatter 只两字段；正文含五步路由、22 行路由表、六条“理解与对齐”路由（指向 hub 原件绝对路径，`teach` 必须调 `how` + `why`，`how` 无只读子代理时主线程只读降级）、reference 读取规则、验证 gate、与 poteto-mode 的并存规则。跑 `wc -w` ≤900。
4. 写六个 `adapters/*.md`，每份含：装在哪、怎么触发、工具映射、缺什么、注意事项、一条验证命令。
5. 跑第 5 节校验脚本与下列验收：
   - 22 个 playbook 标题集合等于母本 22 个文件名（去 `.md`）。
   - 24 条原则标题集合等于母本 24 个 `principle-*` 目录名（去 `principle-`）。
   - `SKILL.md` 中不出现 `Task`、`AskQuestion`、`.cursor`、`readonly`、`environment: "cloud"`、`/loop` 这些专有词；必须用中性说法或指向 adapters。
6. 不改 hub 根、不安装。把命令输出贴进报告。
