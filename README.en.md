# pstack-any

中文：[README.md](README.md) | **English**

A harness-neutral, self-contained distillation of the pstack methodology: one entry skill, 22 playbooks, 24 principles, a verification-skill generator, a signal reader, and six verbatim upstream understanding skills. Nine skills ship in the package.

This is not all 60 pstack skills repackaged. It keeps the part that changes outcomes: **verify first, route second, parallelize last.**

## Relationship to pstack

| | Upstream pstack | pstack-any |
| --- | --- | --- |
| Skills | 60 | 9 (3 core + 6 understanding skills) |
| Entry text | `poteto-mode` 1,719 words (measured `wc -w`) | 839 words (measured `wc -w`); playbooks and principles load on demand |
| Understanding skills | 6 separate skills | Copied verbatim into the package; the entry reads the package copy first |
| Cursor dependencies | `Task`, `.cursor/rules`, Bugbot, Automations, `/loop` | Removed; differences documented in `adapters/` |
| Model roles | Cursor model slugs | `models.json` with `inherit-parent` fallback |
| Verification | `create-verification-skill` | `pstack verify init` writes a runnable script |
| Distribution | Depends on a repository/hub layout | A clone is complete; no pre-installed hub required |

Kept: the five-part prompt method, verification-first sequencing, the 24-principle vocabulary, playbook routing, read-only investigation, and parallel slicing.

Not kept: Cursor-specific Automations, Bugbot, cloud agents, the `ketchup` video version, and `make-bot-ui`. They may still exist in another hub, but they are not on this package's default loading surface.

## What is inside

| Skill | Purpose |
| --- | --- |
| `pstack-any` | Entry point: restates the goal, selects one playbook, carries hard rules and the principle index |
| `pstack-verify` | Reads a repository, then generates `<repo>/.pstack/verify-<app>/` with an executable `verify.sh` and a feature map |
| `pstack-pulse` | Reads X / GitHub usage signal, labels evidence strength, and writes an adoption brief |
| `why` | Traces why a decision was made; separates the author's words, inference, and what the record cannot answer |
| `how` | Read-only exploration of how something runs, where it belongs, and which package owns it |
| `in-your-own-words` | Restates what the user is really trying to do; align before acting |
| `teach` | Teaches along an understanding path; must call `how` and `why` |
| `reframe` | Replaces vague descriptions with professional terms and a sharper problem frame |
| `sharpen` | Makes a task deeper, not bigger |

The first three are the install unit. The last six are original upstream pstack skill files, MIT-licensed, copied verbatim and distributed without modification. The entry reads them by path; they do not need separate links in each host's skill directory.

## Install

### Universal (recommended)

Node.js >= 18, any platform:

```bash
node bin/pstack.mjs install
```

Dry run first:

```bash
node bin/pstack.mjs install --dry-run
```

Install does three things: links the three core skills into the six harness skill directories, puts `pstack` on PATH (POSIX writes `~/.local/bin`), and tells you to open a new session. It **does not require an existing hub** and does not copy a hub copy first; links point directly at this package's `skills/<name>`.

### macOS / Linux (bash)

```bash
./bin/pstack install
./bin/pstack install --dry-run
```

`bin/pstack` keeps mode 100755. The bash and Node versions have the same behaviour; use bash on macOS/Linux, and `.cmd` / `.ps1` / `.mjs` on Windows.

### Windows

```bat
bin\pstack.cmd install
```

```powershell
powershell -ExecutionPolicy Bypass -File bin\pstack.ps1 install
```

```bat
node bin\pstack.mjs install
```

On Windows, `install` creates directory links under `%USERPROFILE%\.claude\skills`, `%USERPROFILE%\.codex\skills`, `%USERPROFILE%\.pi\agent\skills`, `%USERPROFILE%\.agents\skills`, `%USERPROFILE%\.codebuddy\skills`, and `%USERPROFILE%\.config\opencode\skill`. Links use `fs.symlink(..., "junction")`, which does not require administrator rights; only if junction creation fails does it fall back to a full directory copy, printing `copied instead of junction`.

**Windows is not tested.** The authoring machine is macOS, with no Windows runtime. Substitute verification performed: every `pstack.mjs` command (`--help`, `route --test --check-paths`, `route --playbook --test`, `lint`, `panel`, `status`, `doctor`, `install`, `sync`, `verify init`) was run on macOS with Node, and every `process.platform === "win32"` branch was reviewed; the real behaviour of junctions and `%USERPROFILE%` still needs a Windows check.

### Verify the install

```bash
pstack status          # link state for the three core skills across six hosts
pstack doctor          # package skills, broken links, mislinks, PATH, X token
pstack route --test --check-paths   # six trigger sentences -> six skills, checking files
```

Open a new session after installing; skill lists are loaded at session start.

## Quick start

First, generate verification capability in the repository you care about:

```bash
cd ~/path/to/repo
pstack verify init . --name myapp
```

Fill every `TODO(agent)` in the generated `SKILL.md`, then run it once:

```bash
./.pstack/verify-myapp/scripts/verify.sh
```

For later work, use this shape:

```text
/pstack-any CSV export drops the last row after a retry, failed job 4812. Reproduce first, then fix.
Done when a 60k-row fixture exports every row. Show me row counts before and after.
```

Five parts: goal, a checkable finish condition, the evidence you want, what you already know, and the real constraints. Deliberately omitted: how to do it, and your guessed cause.

If you do not know which playbook fits, state the goal and let the entry route it.

## Route self-check: `--check-paths`

The old `route --test` only checked which name a sentence maps to, so it printed 6/6 PASS even when the target `SKILL.md` did not exist. `--check-paths` now fails when the target file is missing and exits nonzero.

```bash
./bin/pstack route --test --check-paths
node bin/pstack.mjs route --test --check-paths
```

Expected:

```text
PASS why  <- 为什么当初选这个方案
PASS how  <- 这个模块该放哪个包
PASS in-your-own-words  <- 我要做的其实是 X，你复述一下
PASS teach  <- 讲懂我这套调度
PASS reframe  <- 这行话怎么说
PASS sharpen  <- 这活怎么做得更深
route: 6/6
```

Lookup order: first `<pstack home>/skills/<name>/SKILL.md`, then `<hub>/<name>/SKILL.md` (hub selected by `PSTACK_HUB`). If neither exists, plain `route` prints `该技能未安装` explicitly instead of skipping silently.

## Quick start by host

### Claude Code

After install, `~/.claude/skills/pstack-any` points at this package's `skills/pstack-any`. Open a new session and use `/pstack-any <goal>`, for example:

```text
/pstack-any CSV export drops the last row after a retry. Reproduce first, then fix.
```

For read-only exploration use `subagent_type: "Explore"` and state "do not edit files" in the brief. See `adapters/claude.md` for the full mapping.

### Codex

After install, `~/.codex/skills/pstack-any` is linked. Open a new session and use `$pstack-any <goal>` or `use pstack-any: <goal>`. To prevent implicit selection, add `agents/openai.yaml` inside the skill directory:

```yaml
policy:
  allow_implicit_invocation: false
```

Codex only reads five frontmatter keys, so the shared file carries only `name` + `description`. See `adapters/codex.md` for the full mapping.

### pi

After install, `~/.pi/agent/skills/pstack-any` is linked. Use `/skill:pstack-any <goal>`, or name it in the prompt. Use `/reload` after editing a skill; no restart is needed. Subagents come from `pi-subagents`; if absent, run sequentially and keep the same evidence bar. See `adapters/pi.md` for the full mapping.

### eta / Alma

After install, `~/.agents/skills/pstack-any` is linked. Name `use pstack-any: <goal>` in the prompt. eta cannot switch models per call, so the review-panel family count is limited by session-start configuration; Alma may also scan `~/.claude/skills` and `.agents/skills`, keeping one canonical link. See `adapters/eta.md` for the full mapping.

### CodeBuddy

After install, `~/.codebuddy/skills/pstack-any` is linked. Name `use pstack-any: <goal>` in the prompt. There is no CodeBuddy binary on this machine, so slash commands and subagent behaviour are untested; assume sequential execution and do not claim multi-model review support. See `adapters/codebuddy.md` for the full mapping.

### opencode

The local link is `~/.config/opencode/skill/pstack-any` (singular); newer documentation uses `skills` (plural), and opencode also scans `~/.claude/skills` and `~/.agents/skills`. Load it by ID `pstack-any`; restart after edits, because skills are not hot-reloaded. See `adapters/opencode.md` for the full mapping.

## Commands

| Command | Purpose |
| --- | --- |
| `pstack install [agent..]` | Link the three core skills into hosts and install the CLI |
| `pstack sync` | Repair existing links so they point at this package; `--dry-run` only prints |
| `pstack status` | Link state for the three core skills across six hosts |
| `pstack doctor` | Package skills, broken links, mislinks, PATH, X token |
| `pstack uninstall [agent..]` | Remove links; package files stay |
| `pstack verify init [repo]` | Generate a verification skill and script |
| `pstack verify run [repo]` | Run the generated `verify.sh` |
| `pstack pulse "<topic>"` | Fetch X / GitHub signal and write a digest |
| `pstack panel` | Resolve review seats; measured 2/3 locally, prints the missing families and exits nonzero |
| `pstack rules install claude` | Write Claude Code per-role model rules |
| `pstack principles [name]` | Look up a principle |
| `pstack playbook [name]` | Look up a playbook |
| `pstack route "<sentence>"` | Show which understanding skill the entry routes to |
| `pstack route --test --check-paths` | Run six trigger checks; require both the target skill and every `references/*.md` cited by the entry |
| `pstack route --playbook "<sentence>"` | Show which playbook the entry routes to (`--playbook --test` runs eight checks) |
| `pstack harness` | Show the six-host adapter table |
| `pstack lint` | Check the core skills for leftover Cursor-specific terms |

## What the X and public-source evidence says

Source note: this machine has no X credentials, the live X API returns 401, `r.jina.ai` is blocked, and nitter is offline. The summary below comes from `research/sources.tsv` (line-by-line excerpts from X, Reddit, HN, and blogs) and from the GitHub API queried directly. It is **not** a live X timeline capture.

Evidence strength has three labels: author statement, single third-party measurement, community report.

### 1. Build verification first

@poteto said on 2026-09-01: "The most critical skill to have in your toolbox is a high quality verification skill." (author statement, strong)

Every third-party measurement points the same way: the gain comes from the agent being able to prove it is right, not from the 60 skills themselves.

### 2. Simple work loses money; evidence work pays back

- @dwkim601 ran five small tasks with hidden tests on sonnet: both sides scored 15/15; with pstack cost $3.455, without cost $2.435, about 1.4x (single third-party measurement, medium).
- exploreday.in ran the same two-line bug fix: same result, 67% more cost (single third-party measurement, medium).
- Rob O'Shaughnessy ran the same project both ways: 30 minutes became 1 hour, but caught three agent-invented "done" claims (single third-party measurement, medium).

The entry says the same: do not run the heavy loop for a two-line bug, pure formatting, or a one-off small change.

### 3. Parallelism only works on clean slices

The recurring failure in first-hand reports is multiple workers writing the same file, sharing a branch, or an external worker losing the parent session's MCP connection. The `parallel` playbook therefore starts from "split only along boundaries with no shared mutable state".

### 4. Feature maps go stale

Matt Pocock's 2026-09-25 reservation: feature maps "goes stale quickly and can confuse agents if it's not kept up to date" (third party, medium).

`pstack-verify` therefore builds maintenance into the flow: rerun it when code changes; a stale map is more dangerous than no map.

### 5. Adversarial review is not the default

@poteto shifted on 2026-11-03: "adversarial reviews mostly a waste of tokens", preferring tokens on empirical and formal verification (author statement, strong, but an opinion change).

`interrogate` is therefore not on the default loading surface. Name it when needed.

### Best use, compressed to five rules

1. Build `verify-<app>` for the repository before starting long work.
2. Use `pstack-any` only for work that needs reproduction, evidence, or a design tradeoff; use a short loop for small edits.
3. Push one verifiable unit at a time; verify before the next.
4. Parallelize only independent slices; one worker per worktree or directory.
5. A multi-model panel must really span three provider families; if there are only two, say "2/3" explicitly and never silently collapse to one.

## Six-host mapping

| Harness | Skill directory (mac/Linux) | Windows | Subagent | Read-only exploration | Rules/injection |
| --- | --- | --- | --- | --- | --- |
| Claude Code | `~/.claude/skills` | `%USERPROFILE%\.claude\skills` | `Agent` | `Explore` | `~/.claude/rules/` |
| Codex | `~/.codex/skills` | `%USERPROFILE%\.codex\skills` | `spawn_agent` | brief forbids edits | `AGENTS.md`, optional hooks |
| pi | `~/.pi/agent/skills` | `%USERPROFILE%\.pi\agent\skills` | unconfirmed | main thread | `AGENTS.md` |
| eta / Alma | `~/.agents/skills` | `%USERPROFILE%\.agents\skills` | `spawn_agent` | brief forbids edits | persona + `AGENTS.md` |
| CodeBuddy | `~/.codebuddy/skills` | `%USERPROFILE%\.codebuddy\skills` | unconfirmed | main thread | `AGENTS.md` |
| opencode | `~/.config/opencode/skill` | `%USERPROFILE%\.config\opencode\skill` | unconfirmed | main thread | `AGENTS.md` |

See `adapters/` for the full mapping. On the three hosts without confirmed subagents, `how` degrades to read-only exploration in the main thread and says so in the reply.

`disable-model-invocation` has defined semantics only in Claude Code. Other hosts are treated as "the description may enter context", so the entry and the three core skills keep their descriptions short.

## Verification generator

```bash
pstack verify init <repo> --name <app>
```

Detects Node / Python / Rust / Go / Swift / Make and writes:

```text
<repo>/.pstack/verify-<app>/SKILL.md
<repo>/.pstack/verify-<app>/scripts/verify.sh
<repo>/.pstack/verify-<app>/features/README.md
```

`verify.sh` runs build, test, and lint in order; set `PSTACK_SMOKE_URL` to add an HTTP smoke check. Evidence lands in `.pstack/evidence/<timestamp>/`.

The generator detects commands, not behaviour. Every `TODO(agent)` in `SKILL.md` must be filled by reading the code. A generated verification skill that was never run is a draft.

The Node version does not call `python3` or `chmod`; template substitution and permissions stay inside `node:fs`. On Windows it still writes `verify.sh` but does not set a POSIX executable bit; run it through Git Bash or WSL.

## pulse: X and GitHub signal

```bash
pstack pulse "pstack" --source all --limit 50
```

X needs `X_BEARER_TOKEN`; without it the tool says so and skips X. GitHub is free but rate-limited; set `GITHUB_TOKEN` if needed. You can also import hand-collected posts as JSON with `--from`.

Output is `~/.pstack/pulse/<time>-<topic>/digest.md`, sorted by likes/reactions, with an evidence-strength table. The `pstack-pulse` skill turns the digest into an adopt / adapt / skip decision.

## Dependencies and prerequisites

- Node version: Node.js >= 18, using only `node:fs`, `node:path`, `node:os`, and built-in `fetch`. It does not call `grep`, `sed`, `awk`, `diff`, `readlink`, `ln -s`, or `chmod`.
- bash version: `bash` 3.2+, `python3`, `jq`, and `curl` (the last three only for `verify init` / `pulse`).
- Package directory: defaults to `bin/..`; set `PSTACK_HOME` to override. The hub is only a fallback lookup path for understanding skills, selected by `PSTACK_HUB`; when unset, a package inside `<hub>/.plugins/pstack-any/` auto-detects `<hub>`, otherwise it falls back to `~/.pstack/hub`.
- A clone is complete: `install`, `sync`, `status`, `doctor`, `route --test --check-paths`, `lint`, `panel`, and `verify init` all work without a pre-installed hub.
- `pulse` needs network; the X branch needs `X_BEARER_TOKEN` and skips explicitly without it; the GitHub branch works but is rate-limited.
- Local `panel` has only the deepseek and glm families and measures `2/3`, exiting nonzero. That is a configuration fact, not a code failure.

## What is not verified

- **Windows is not tested**: no Windows machine. Every command was run with Node on macOS, and the `win32` branches were reviewed; junctions, `%USERPROFILE%`, `pstack.cmd`, and `pstack.ps1` still need Windows acceptance.
- Whether pi, CodeBuddy, and opencode really support subagents is untested. The adapters assume "no", which is the conservative choice.
- The behaviour of `disable-model-invocation` outside Claude Code is unknown.
- This machine has no X token; the X branch of `pulse` was tested only on the error path, not against a live search.
- The GitHub branch of `pstack pulse` was run for real (10 results, see `~/.pstack/pulse/`).
- The verification generator was run in a temporary Node repository: build/test/lint passed and the evidence directory was created.

## What this deliberately does not do

- **It does not promise cost savings.** The measurements in `research/` include small tasks where pstack was more expensive with the same result. Value is concentrated in work that needs reproduction, evidence, or a design tradeoff; do not use the heavy loop for a two-line bug or a one-off small change.
- **It does not cover Cursor-proprietary surfaces.** Automations, Bugbot, and cloud agents are not here. On another host, skip those steps and write `Skipped in <harness>: <step>.`.
- **It does not fake a three-family panel.** This machine has only deepseek and glm; `pstack panel` prints `2/3`, names claude and gpt as missing, and refuses to call itself a multi-model panel. Never silently collapse to one family, and never treat catalog ids as usable seats.
- **It does not rewrite the six understanding skills.** `why` / `how` / `in-your-own-words` / `teach` / `reframe` / `sharpen` are upstream text, distributed with the package; the entry routes to them by path without rewriting or rephrasing.
- **It does not guarantee the target project passes.** The verification gate runs the target project's own build / test / lint / smoke. Templates are scaffolding, not evidence; a `verify.sh` that was never run is a draft.

## Evidence

- `research/sources.tsv`: line-by-line excerpts and sources from X, Reddit, HN, and blogs.
- `research/x-field-report.md`: field evidence organized by topic.
- `research/repro-726.md`: one reproducible failure record.
- `research/to-adopt.md`: adoption recommendations from the evidence.
- `research/harness-load-20261206.md`: loading surface and context cost for the six hosts.

## License and upstream attribution

This package is MIT-licensed; see `LICENSE`. Upstream pstack is by Lauren Tan (poteto), version 0.15.51, commit `ab87fbc`: <https://github.com/cursor/plugins/tree/main/pstack>.

The six understanding skills are original upstream pstack skill files (MIT, Lauren Tan, pstack 0.15.51, commit `ab87fbc`), copied verbatim, distributed with this package, and unmodified. See `NOTICE`.

## Layout

```text
pstack-any/
  README.md            Chinese, primary document
  README.en.md         English, full translation
  INSTALL.md           install and uninstall
  plugin.json          package metadata
  NOTICE               upstream attribution
  LICENSE              MIT
  bin/pstack           macOS / Linux CLI (bash)
  bin/pstack.mjs       Node >= 18 cross-platform CLI
  bin/pstack.cmd       Windows cmd shim
  bin/pstack.ps1       Windows PowerShell shim
  skills/pstack-any/   entry SKILL.md + references/playbooks.md + references/principles.md
  skills/pstack-verify/
  skills/pstack-pulse/
  skills/why/          upstream text
  skills/how/
  skills/in-your-own-words/
  skills/teach/
  skills/reframe/
  skills/sharpen/
  adapters/            six-host mapping
  models.json          role -> model
  research/            X/public-source evidence
  templates/           verification-skill templates
```

## Maintenance

Upstream shipped about 20 patch releases in 18 days. Do not chase every version. Changes concentrate in three places: playbooks, principles, and the verification flow; only changes there require a new distillation.

After editing, run:

```bash
./bin/pstack route --test --check-paths
node bin/pstack.mjs route --test --check-paths
./bin/pstack lint
node bin/pstack.mjs lint
./bin/pstack install --dry-run
./bin/pstack doctor
```

The text and exit codes of `route` and `lint` must match between the two versions; displayed paths may differ, but both must resolve.
