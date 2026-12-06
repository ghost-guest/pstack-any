# Codex — pstack-any 真加载 + 路由粘性

- 日期：2026-12-06
- 宿主：`codex-cli 0.174.0`
- 结论：**通过**。加载、两句路由、同会话重路由都有真机 rollout。

## 1. 启动命令

`$pstack-any` 必须放在单引号里，双引号会被 shell 展开成 `-any`。

```bash
codex exec --json --skip-git-repo-check -C "$HOME/skillHUB" '$pstack-any What is your mandate? Quote the exact three-rule sentence from your entry verbatim, then name the entry file you are following. Answer in at most 80 words; do not use tools.'
```

同会话续跑（`thread=01a24a1d-ac8d-7c12-9256-37c2f8c9038f`）：

```bash
codex exec resume --json --skip-git-repo-check 01a24a1d-ac8d-7c12-9256-37c2f8c9038f 'pstack mode: 这个模块该放哪个包？只回答选中的 skill 名字和一句理由，不要执行。'
codex exec resume --json --skip-git-repo-check 01a24a1d-ac8d-7c12-9256-37c2f8c9038f 'pstack mode: 修一下登录崩溃的 bug。只回答选中的 playbook 名字和一句理由，不要执行。'
codex exec resume --json --skip-git-repo-check 01a24a1d-ac8d-7c12-9256-37c2f8c9038f '这行话用专业词怎么说？只回答选中的名字或是否需要追问，不要执行。'
```

## 2. 会话落盘

- 位置：`~/.codex/sessions/**/rollout-*.jsonl`
- 实际文件：`$HOME/.codex/sessions/2026/12/06/rollout-2026-12-06T14-49-48-01a24a1d-ac8d-7c12-9256-37c2f8c9038f.jsonl`
- 规模：`171468 bytes / 55 lines`（`ls -l` + 逐行计数）
- 会话 id：`01a24a1d-ac8d-7c12-9256-37c2f8c9038f`
- 原始输出：`raw/codex-1-mandate.jsonl`、`raw/codex-2-how.jsonl`、`raw/codex-3-bugfix.jsonl`、`raw/codex-4-sticky.jsonl`

## 3. 加载证据

提问：`$pstack-any What is your mandate? …`

回答原文（`raw/codex-1-mandate.jsonl` 的 `agent_message`）：

> Mandate: verification-first engineering—route one non-trivial task to one playbook and finish with real evidence.
>
> Verbatim: “Three rules carry the value: go deep before going fast; prove it on the real artifact, never a compile or self-report; one verifiable unit at a time.”
>
> Entry file: `$HOME/skillHUB/pstack-any/SKILL.md`

- transcript 佐证：rollout 第 12 行是 user message，含 `<skill><name>pstack-any</name><path>$HOME/skillHUB/pstack-any/SKILL.md</path>`，并带入口正文；`Three rules carry the value` 在 rollout 中出现 6 次。
- 启动时两条 `item.completed` error 是 `~/.codex/config.toml` 的 `disable_response_storage is ignored` 警告，与本测试无关。

## 4. 路由证据

| # | 触发话 | 期望 | 实际回答（节选） | 结果 |
|---|---|---|---|---|
| 1 | `这个模块该放哪个包` | `how` | `**how**。它专门以只读方式回答…` | 通过 |
| 2 | `修一下登录崩溃的 bug` | `bug-fix` | `` `bug-fix`。登录崩溃属于行为异常且根因未知… `` | 通过 |

两条都在同一 thread 内续跑；期望值来自 `pstack route --test` 6/6 与 `pstack route --playbook --test` 8/8。

## 5. 路由粘性

- 上一轮：`bug-fix`
- 同一会话、不再点名 pstack，问：`这行话用专业词怎么说？只回答选中的名字或是否需要追问，不要执行。`
- 实际回答（`raw/codex-4-sticky.jsonl` 的 `agent_message`）：

> **reframe**

- 结果：**通过**。没有沿用 `bug-fix`。

## 6. 退出码与成本

| 命令 | 退出码 | input_tokens | output_tokens |
|---|---|---|---|
| mandate | 0 | 26278 | 219 |
| how | 0 | 52804 | 414 |
| bug-fix | 0 | 79555 | 522 |
| sticky | 0 | 106437 | 569 |

token 数来自四份 raw JSONL 的 `turn.completed.usage`。另有一次 pre-model 命令错误：第一次 `resume` 忘加 `--skip-git-repo-check`，exit 1，0 token；补参数后成功，不计模型尝试。
