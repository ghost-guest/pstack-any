中文：[README.md](README.md)

# pstack-any

The methodology core of pstack, distilled into **one entry skill plus seven companions** that work across Claude Code, Codex, pi, eta, CodeBuddy, and opencode.

This is not a re-upload of the 60 upstream skills. What decides success is **order**: verification first, routing second, parallelism last. Without the first stage, everything after it only gets more expensive.

## Relationship to upstream pstack

| | Upstream pstack | pstack-any |
| --- | --- | --- |
| Skills | 60 | 8 (entry + verification + 6 understanding skills) |
| Entry size | `poteto-mode` ~3600 words, re-read by every worker | 833 words (`wc -w`), playbooks and principles read on demand |
| Understanding skills | 6 separate skills | Copied verbatim into this package under `skills/`, deployed by `install` |
| Cursor dependencies | `Task`, `.cursor/rules`, Bugbot, Automations, `/loop` | Removed; differences documented in `adapters/` |
| Model roles | Cursor model slugs | `models.json` with an `inherit-parent` fallback |
| Verification | `create-verification-skill` | `pstack verify init` emits a runnable script |

Kept: the five-part prompt, verification-first, the 24 principles, the 22 playbook routes, read-only investigation, parallel slicing.

Dropped: Cursor-only Automations, Bugbot, cloud agents, `ketchup`, `make-bot-ui`. They are not in the default loading surface.

## What is in the package

| Skill | Purpose |
| --- | --- |
| `pstack-any` | Entry. Restates the goal, picks one playbook, carries the hard rules and principle index |
| `pstack-verify` | Reads a repo and generates `<repo>/.pstack/verify-<app>/` with a runnable `verify.sh` and feature map |
| `why` | Answers "why is it like this, why not Y" from commits and PRs, separating author quotes from inference |
| `how` | Read-only codebase exploration: runtime flow and where a module belongs |
| `in-your-own-words` | Restates the goal and the problem before any work starts |
| `teach` | Calls `how` + `why` to explain something properly |
| `reframe` | Supplies the professional vocabulary, then rewrites the description with it |
| `sharpen` | Makes the task deeper, not bigger, then rewrites the prompt |

The entry routes the six understanding skills by package-relative path (`../<name>/SKILL.md`); there is no second copy of their text.

The 22 playbooks and 24 principles live in `skills/pstack-any/references/`. Only the routed section is read, never the whole file up front.

## Install

On any new machine, two commands:

```bash
git clone https://github.com/ghost-guest/pstack-any ~/pstack-any
cd ~/pstack-any && ./bin/pstack install claude     # Windows: pstack.cmd install claude
```

What `install` does:

- Symlinks the 8 packaged skills into the target harness skill directories (mac / Linux).
- On Windows, `pstack.cmd` runs `bin/pstack.mjs`, which uses directory junctions; no admin rights needed.
- Copies no text and creates no hub copy. The package directory is the only source.
- Rebuilds existing links, so the command is idempotent.
- Links `pstack` into `~/.local/bin` (leaves a pre-existing non-symlink file untouched).

Install for all six harnesses:

```bash
./bin/pstack install
```

Preview without writing:

```bash
./bin/pstack install --dry-run
```

Open a new session afterwards. All six harnesses scan skill directories at startup; the current session does not hot-reload.

## Five-minute start

First, give the repo you care about a verification capability:

```bash
cd ~/path/to/repo
~/pstack-any/bin/pstack verify init . --name myapp
```

Fill every `TODO(agent)` in the generated `SKILL.md`, then run it once:

```bash
./.pstack/verify-myapp/scripts/verify.sh
```

For every later task, use this shape:

```text
/pstack-any CSV export drops the last row on retry; failing job is 4812. Reproduce, then fix.
Done when: every row of the 60k-row fixture is exported. Show me before/after row counts.
```

Five parts: goal, checkable finish condition, evidence to look at, what you already know, real constraints. Deliberately absent: how to do it, your guessed cause.

If you do not know which playbook fits, state the goal and let the entry choose.

## Triggering in each harness

| Harness | Skill directory | Trigger |
| --- | --- | --- |
| Claude Code | `~/.claude/skills` | `/pstack-any <goal>` |
| Codex | `~/.codex/skills` | `$pstack-any <goal>` or `use pstack-any:` |
| pi | `~/.pi/agent/skills` | `/skill:pstack-any <goal>` |
| eta / Alma | `~/.agents/skills` | Name it in the prompt: `use pstack-any:` |
| CodeBuddy | `~/.codebuddy/skills` | Name it in the prompt: `use pstack-any:` |
| opencode | `~/.config/opencode/skill` | Load skill ID `pstack-any`, or name it |

Full tool maps, read-only subagent fallbacks, and model-selection details are in `adapters/<harness>.md`.

## Commands

| Command | Purpose |
| --- | --- |
| `pstack install [agent..]` | Link the 8 skills into harness directories and install the CLI; `--dry-run` previews |
| `pstack sync` | Repair existing links so they point at the current package |
| `pstack status` | 8 skills × six harnesses link table |
| `pstack doctor` | Missing skills, broken links, wrong links, PATH |
| `pstack uninstall [agent..]` | Remove links; package files stay |
| `pstack verify init [repo]` | Generate the verification skill and runnable script |
| `pstack verify run [repo]` | Run the generated `verify.sh` |
| `pstack panel` | Resolve review seats, print distinct model ids and family count; prints n/3 and exits non-zero below 3 |
| `pstack rules install claude` | Write Claude Code role-model rules |
| `pstack principles [name]` | Look up a principle |
| `pstack playbook [name]` | Look up a playbook |
| `pstack route "<sentence>"` | Show the understanding-skill route; `--test` runs 6 checks, `--check-paths` also requires the target skill and every `references/*.md` cited by the entry |
| `pstack route --playbook "<sentence>"` | Show the playbook route; `--playbook --test` runs 8 checks |
| `pstack harness` | Six-harness adapter table |
| `pstack lint` | Fail on leftover Cursor-specific names |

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

`verify.sh` runs build, test, lint in order. Set `PSTACK_SMOKE_URL` to add an HTTP smoke check; evidence lands in `.pstack/evidence/<timestamp>/`.

The generator detects commands, not behaviour. Every `TODO(agent)` in `SKILL.md` must be filled in by an agent reading the code. A verification skill that has never been run is only a draft.

## Dependencies and prerequisites

- **No pre-existing hub and no pre-installed pstack.** The cloned directory is the source; `install` only creates links and never depends on any external hub directory.
- macOS / Linux: bash 3.2+, standard coreutils (`grep`, `sed`, `awk`, `ln`, `readlink`), and `jq`. `verify init` also needs `python3` for template rendering.
- Windows: Node.js ≥ 18, invoked through `pstack.cmd` or `pstack.ps1`, which run `bin/pstack.mjs`. Directory links use junctions; no developer mode or admin rights required.
- `pstack panel` reads the packaged `models.json`. On this machine only 2 families are available; see "What this deliberately does not do".
- After install or upgrade, open a new session so the harness rescans its skill directory.

## What this deliberately does not do

- **No cost-saving promise.** All three public comparisons show pstack costing more: five small tasks $3.455 vs $2.435 (~1.4×), the same two-line bug fix 67% more, the same project twice 30 min → 1 h. Each is n=1; direction agrees, magnitude is unproven. Use it only for work that needs reproduction, evidence, or design tradeoffs.
- **No Cursor-only features.** Automations, Bugbot, cloud agents, `ketchup`, and `make-bot-ui` are not here. Use upstream pstack for those.
- **No live X / GitHub harvesting.** Public-source research is static, kept in `research/`, and is not a runtime capability.
- **No pretending the multi-model panel is full.** `pstack panel` reports `2/3` on this machine: deepseek and glm present, claude and gpt missing. It prints the gap and exits non-zero; it never silently collapses to one family.
- **No third copy of any skill.** All six harness links point at this package's `skills/`; there is no hub copy and no per-harness text.

## Public-source research (static evidence)

`research/sources.tsv` is a line-by-line digest of X, Reddit, HN, and blog posts. `research/x-field-report.md` is the layered report. `research/repro-726.md` reproduces the "cites principles without reading them" failure on this machine.

Three cost comparisons:

- @dwkim601: five small tasks with hidden tests, 15/15 both ways; with pstack $3.455, without $2.435, about 1.4×.
- exploreday.in: the same two-line bug fix, identical result, 67% more cost.
- Rob O'Shaughnessy: the same project twice, 30 min → 1 h, but caught three fabricated "done" claims.

Compressed into five rules:

1. Generate `verify-<app>` for a repo before starting long work.
2. Turn on `pstack-any` only for work that needs reproduction, evidence, or design tradeoffs; small edits take the short loop.
3. Ship one verifiable unit at a time.
4. Parallelise only along independent slices, one worker per worktree or directory.
5. A multi-model review must actually span three provider families; if it cannot, say `2/3` explicitly.

`research/load-proof/` holds the real-load and routing-stickiness evidence for the six harnesses. Raw session data (`raw/`) is not published.

## Not verified

- **Windows native is untested.** There is no Windows machine here. `bin/pstack.mjs` passes a syntax check and its output is compared command-by-command with the bash version; real junctions, `pstack.cmd`, and PowerShell execution still need a real-machine run.
- Whether pi, CodeBuddy, and opencode truly support subagents is not fully tested. The adapters assume "no", which is the conservative choice.
- `disable-model-invocation` behaviour outside Claude Code is not fully verified.
- Multi-model review is proven for 2 families only; the third (claude / gpt) is unavailable on this gateway.

## Layout

```text
pstack-any/
  README.md            Chinese (primary)
  README.en.md         English
  INSTALL.md           install, upgrade, uninstall
  SPEC.md              design and contracts
  plugin.json          package metadata
  NOTICE               upstream attribution
  LICENSE              MIT
  bin/pstack           macOS / Linux CLI
  bin/pstack.mjs       Windows / Node CLI
  bin/pstack.cmd       Windows entry
  bin/pstack.ps1       PowerShell entry
  skills/pstack-any/   entry + references/playbooks.md + references/principles.md
  skills/pstack-verify/
  skills/why/  skills/how/  skills/in-your-own-words/
  skills/teach/  skills/reframe/  skills/sharpen/
  adapters/            six-harness maps
  models.json          roles -> models
  research/            public sources and measured evidence
  templates/           verification templates
```

## Maintenance

Upstream shipped around 20 patch releases in 18 days. Do not chase every one. Changes concentrate in three places: playbooks, principles, verification flow. Re-distil only when those change.

After a change:

```bash
./bin/pstack lint
./bin/pstack route --test --check-paths
./bin/pstack route --playbook --test
./bin/pstack install
./bin/pstack doctor
```

## License

MIT. Upstream pstack 0.15.51 (commit `ab87fbc`), author Lauren Tan (poteto). The six understanding skills are copied verbatim from upstream under the same MIT license; see `NOTICE` and `LICENSE`.
