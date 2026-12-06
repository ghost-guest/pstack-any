# Harness load and route evidence — 2026-12-06

All commands run from `/tmp`, read-only prompts. A host passes only when it
names the real `SKILL.md` it read or the playbook it routed to.

## Claude Code

```bash
claude -p 'Do not modify any files. Use the pstack-any skill (read it first). Reply with exactly two lines: MANDATE=<the three rules that carry the value, one line> and FILE=<absolute path of the SKILL.md you read>. Nothing else.'
```

```text
[claude-code:unrecognized_model] {"model":"auto/deepseek-v4.1-flash","query_source":"sdk"}
MANDATE=先深入再求快；在真实产物上验证，绝不靠编译或自述；一次只推进一个可验证单元。
FILE=$HOME/.claude/skills/pstack-any/SKILL.md
```

PASS load. The model-alias warning is the host's, not the skill's.

## Codex

```bash
codex exec --skip-git-repo-check 'Do not modify any files and do not run commands that write. Use the pstack-any skill (read it first). Reply with exactly two lines: MANDATE=<the three rules that carry the value, one line> and FILE=<absolute path of the SKILL.md you read>. Nothing else.'
```

```text
hook: PostToolUse
hook: PostToolUse Completed
MANDATE=go deep before going fast; prove it on the real artifact, never a compile or self-report; one verifiable unit at a time
FILE=$HOME/.codex/skills/pstack-any/SKILL.md
hook: Stop
hook: Stop Completed
MANDATE=go deep before going fast; prove it on the real artifact, never a compile or self-report; one verifiable unit at a time
FILE=$HOME/.codex/skills/pstack-any/SKILL.md
```

PASS load. The existing `clawd-on-desk` / `orca` hooks still fired.

```bash
codex exec --skip-git-repo-check 'Use pstack-any. Task: 修一下登录崩溃的 bug。Do not modify files. Reply exactly one line: PLAYBOOK=<the playbook name you routed to>.'
codex exec --skip-git-repo-check 'Use pstack-any. 这个模块该放哪个包？Do not modify files. Reply exactly one line: SKILL=<the understanding skill name you routed to>.'
```

```text
PLAYBOOK=bug-fix
SKILL=how
```

PASS route. `该放哪个包` did not fall through to `figure-it-out`.

## pi

```bash
pi -p 'Do not modify any files. Use the pstack-any skill (read it first). Reply with exactly two lines: MANDATE=<the three rules that carry the value, one line> and FILE=<absolute path of the SKILL.md you read>. Nothing else.'
pi -p 'Use pstack-any. 修一下登录崩溃的 bug。Do not modify files. Reply exactly one line: PLAYBOOK=<the playbook name you routed to>.'
pi -p 'Use pstack-any. 这个模块该放哪个包？Do not modify files. Reply exactly one line: SKILL=<the understanding skill name you routed to>.'
```

```text
MANDATE=go deep before going fast; prove it on the real artifact, never a compile or self-report; one verifiable unit at a time
FILE=$HOME/.pi/agent/skills/pstack-any/SKILL.md
PLAYBOOK=bug-fix
SKILL=how
```

PASS load and route.

## opencode

The configured session model is not in `opencode models`, so a bare
`opencode run` never returned. Passing a listed id fixes it.

```bash
opencode run --pure -m magpie/auto/deepseek-v4.1-flash '...'
```

```text
ProviderModelNotFoundError: Model not found: magpie/auto/deepseek-v4.1-flash.
```

```bash
opencode run --pure -m opencode/deepseek-v4.1-flash-free 'Do not modify files. Use the pstack-any skill. Reply exactly one line: FILE=<absolute path of the SKILL.md you read>. Nothing else.'
```

```text
> build · deepseek-v4.1-flash-free
→ Skill "pstack-any"
FILE=$HOME/.agents/skills/pstack-any/SKILL.md
```

PASS load with an explicit listed model. `anthropic/claude-haiku-4-5` is listed
but produced no output in 90 seconds; not counted as usable.

## Not testable from a CLI

- CodeBuddy: `command -v codebuddy` is empty; no binary to start. Adapter stays
  marked 未实测.
- eta: no `eta` binary; the app is the running session. Its link at
  `~/.agents/skills/pstack-any` resolves, but a second session was not started.

## Result

- Load: claude, codex, pi, opencode (4/4 hosts that have a runnable CLI).
- Route: codex and pi both hit `bug-fix` and `how`.

## Cross-check: `research/load-proof/raw/`

A parallel proof run left raw outputs for the same four hosts. Readings:

| Host | mandate | how | bug-fix | sticky (second task -> reframe) |
| --- | --- | --- | --- | --- |
| claude | PASS | `how` | `bug-fix` | PASS |
| codex | PASS | `how` | `bug-fix` | PASS |
| pi | PASS | `how` | `bug-fix` | PASS |
| opencode | PASS | `how` | `bug-fix` | no file |

The sticky runs used one session and a different second task; all three
returned `reframe`, so the entry re-routed instead of reusing the first
playbook.

## Not verified

- CodeBuddy: no binary.
- eta: no second session started.
- opencode sticky: no raw output for a fourth opencode run.
