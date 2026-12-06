# pstack-any

中文：[README.md](README.md) | **English**

A harness-neutral distillation of the pstack methodology: one small entry skill, 22 playbooks, 24 principles, a verification-skill generator, and a signal reader for Claude Code, Codex, pi, eta/Alma, CodeBuddy, and opencode.

This is not all 60 pstack skills repackaged. It keeps the part that changes outcomes: **verify first, route second, parallelize last.**

## Why not copy the 60 skills

**1. Verification comes first.** An agent that cannot prove a change works will report success from a compile, a log line, or its own summary. `pstack-any` pushes you to create a project-local `verify-<app>` skill with a runnable `verify.sh` before long autonomous work. The generated script is a starting point; its `TODO(agent)` entries must be filled by reading the code.

**2. Routing beats loading everything.** One 811-word entry skill selects one of 22 playbooks and reads only that section. The upstream 60 skills overlap heavily; loading all of them spends context on decision rules the current task does not need.

**3. Parallelism only works on clean slices.** Multiple workers editing the same file, sharing a branch, or depending on a parent session's tool connections produce corrupted work. The `parallel` playbook starts from "split only along boundaries with no shared mutable state", and one worker owns one worktree or directory.

| | Upstream pstack | pstack-any |
| --- | --- | --- |
| Skills | 60 | 3 (entry + verification + signal) |
| Entry text | `poteto-mode` 1,719 words (measured) | 811 words (measured), playbooks and principles loaded on demand |
| Understanding skills | 6 separate skills | Not copied; routed to the hub originals by path |
| Cursor dependencies | `Task`, `.cursor/rules`, Bugbot, Automations, `/loop` | Removed; differences documented in `adapters/` |
| Model roles | Cursor model slugs | `models.json` with `inherit-parent` fallback |
| Verification | `create-verification-skill` | `pstack verify init` writes a runnable script |

## What is inside

| Skill | Purpose |
| --- | --- |
| `pstack-any` | Entry point: restates the goal, selects one playbook, carries hard rules and the principle index |
| `pstack-verify` | Reads a repository, then generates `<repo>/.pstack/verify-<app>/` with an executable `verify.sh` and a feature map |
| `pstack-pulse` | Reads X / GitHub usage signal, labels evidence strength, and writes an adoption brief |

The six understanding skills (`why`, `how`, `in-your-own-words`, `teach`, `reframe`, `sharpen`) are **not in this package**. The entry skill routes to the hub originals at `~/Desktop/skillHUB/<name>/SKILL.md`; copy or paraphrase them only if you accept that the two copies will drift.

| Path | Contents |
| --- | --- |
| `skills/pstack-any/` | Entry `SKILL.md`, `references/playbooks.md`, `references/principles.md` |
| `skills/pstack-verify/` | Verification-skill generator instructions |
| `skills/pstack-pulse/` | Signal-reading instructions |
| `bin/pstack` | The CLI (executable in the repository) |
| `adapters/` | One mapping page per host: install path, tools, fallbacks |
| `templates/` | Templates used by `pstack verify init` |
| `models.json` | Role-to-model table and review-panel seats |
| `research/` | Sources, field report, reproduction, and adoption notes |
| `SPEC.md`, `INSTALL.md` | Design constraints and install/uninstall details |
| `LICENSE`, `NOTICE` | MIT license and upstream attribution |

Measured counts in this checkout:

```bash
wc -w skills/pstack-any/SKILL.md                              # 811
grep -c '^## ' skills/pstack-any/references/playbooks.md      # 22
grep -c '^\*\*' skills/pstack-any/references/principles.md    # 24
find skills -name SKILL.md | wc -l                            # 3
```

Upstream pstack 0.15.51 contains 60 skills, 22 playbooks, and 24 principles. This package borrows the playbooks and principles, not the 60-skill loading surface.

## Install

This repository is the package payload. The CLI expects to live at `<hub>/.plugins/pstack-any/`; it resolves the hub as two directories above the package unless `PSTACK_HUB` is set.

```bash
git clone https://github.com/ghost-guest/pstack-any.git /tmp/pstack-any
mkdir -p ~/Desktop/skillHUB/.plugins
rsync -a --exclude .git /tmp/pstack-any/ ~/Desktop/skillHUB/.plugins/pstack-any/
cd ~/Desktop/skillHUB
./.plugins/pstack-any/bin/pstack install
```

`pstack install` copies the three skills to the hub root, links them into all six hosts, symlinks the CLI to `~/.local/bin/pstack`, and refreshes `manifest.json` when `skillhub` is present. Preview it with `--dry-run`. Open a new agent session afterwards; skills are scanned at startup.

## Quick start by host

### Claude Code

After install, `~/.claude/skills/pstack-any` points at the hub copy. Start a new session and invoke `/pstack-any <goal>`, for example `/pstack-any the CSV export drops its last row on retry; reproduce before fixing`. Read-only exploration uses a `subagent_type: "Explore"` agent with a "do not edit" brief. Full mapping: `adapters/claude.md`.

### Codex

After install, `~/.codex/skills/pstack-any` is linked. Start a new session and invoke `$pstack-any <goal>` or `use pstack-any: <goal>`. To disable implicit invocation, add `agents/openai.yaml` with `policy.allow_implicit_invocation: false` inside the skill directory. Codex accepts only five frontmatter keys, so the shared file intentionally carries just `name` and `description`. Full mapping: `adapters/codex.md`.

### pi

After install, `~/.pi/agent/skills/pstack-any` is linked. Use `/skill:pstack-any <goal>` (or name it in the prompt); `/reload` picks up skill changes without restarting. The subagent tool comes from the `pi-subagents` package and may be absent; if it is absent, run sequentially and keep the same evidence bar. Full mapping: `adapters/pi.md`.

### eta / Alma

After install, `~/.agents/skills/pstack-any` is linked. Name it in the prompt with `use pstack-any: <goal>`. eta has no per-call model override; its review panel is limited to the families configured for the session. Alma may also scan `~/.claude/skills` and `.agents/skills`, so keep one canonical link. Full mapping: `adapters/eta.md`.

### CodeBuddy

After install, `~/.codebuddy/skills/pstack-any` is linked. Name it in the prompt with `use pstack-any: <goal>`; slash-command support and subagent behavior are unverified on this machine. Treat CodeBuddy as sequential by default, and do not claim multi-model review support until you have measured it. Full mapping and conservative fallbacks: `adapters/codebuddy.md`.

### opencode

On the author's machine the link is `~/.config/opencode/skill/pstack-any` (singular); newer documentation uses `skills` (plural), and opencode also scans `~/.claude/skills` and `~/.agents/skills`. Load the skill by ID `pstack-any`, then restart opencode after changing it because skills are not hot-reloaded. Full mapping: `adapters/opencode.md`.

## Dependencies and prerequisites

- `bash` 3.2 or newer, `python3`, `jq`, and `curl`.
- A hub directory with this repository vendored at `.plugins/pstack-any/`, or `PSTACK_HUB=<hub>` exported. `install`, `sync`, `status`, and `doctor` write to and inspect that hub.
- The six understanding skills are external. The route table in `skills/pstack-any/SKILL.md` points at `~/Desktop/skillHUB/<name>/SKILL.md`; if your hub lives elsewhere, edit those six `Read` paths.
- `pstack pulse` needs network access. Its X branch requires `X_BEARER_TOKEN` and skips X with an explicit message when the token is absent; the GitHub branch works but is rate-limited and can use `GITHUB_TOKEN`.
- `pstack verify init` detects build/test/lint commands, but the generated `SKILL.md` still contains `TODO(agent)` entries that require reading the target repository.

**What works in a bare clone.** These commands read only files in this repository:

```bash
./bin/pstack --help
./bin/pstack lint
./bin/pstack route --test
./bin/pstack route --playbook --test
./bin/pstack principles
./bin/pstack playbook
./bin/pstack harness
./bin/pstack panel
./bin/pstack verify init /path/to/target-repo --name demo
```

`lint: ok`, `route: 6/6`, and `playbook-route: 8/8` are the expected deterministic results. `panel` is expected to exit non-zero on the author's machine because only 2 of the 3 required model families are configured.

**What does not work in a bare clone.** `install`, `sync`, `status`, and `doctor` resolve the hub as two levels above the package. In a clone that is the clone's grandparent, not a hub; they will report missing skills or write into the wrong directory. `route` prints the right skill name, but the six understanding skills it points to are not shipped here, so their files will not exist in a bare clone. Do not run `install` from `/tmp/pa-verify` or any other standalone checkout without setting `PSTACK_HUB` and creating the expected hub layout.

## What this does not do

- **No cost-saving promise.** The field evidence in `research/` includes small tasks where pstack cost more and produced the same result. The value is concentrated in work that needs reproduction, evidence, or a design tradeoff.
- **No Cursor Automations, Bugbot, or cloud agents.** Those are Cursor-specific surfaces. On other hosts the corresponding steps are skipped and the reply must say `Skipped in <harness>: <step>.`
- **No fake three-family review.** On the author's machine only two model families are selectable (`deepseek` and `glm`). `pstack panel` prints `2/3` and names the missing family; it must not silently collapse to one model or pretend a third family exists.
- **No reimplementation of the six understanding skills.** They remain separate upstream copies; this package only routes to them.
- **No proof that a target project passes.** The verification gate runs the target project's own build, test, lint, and smoke commands. The templates are scaffolding, not evidence.

## Evidence

`research/` holds the material behind the claims:

- `sources.tsv` — itemized X, Reddit, Hacker News, and blog excerpts with source ids.
- `x-field-report.md` — the field report and its evidence-strength labels.
- `repro-726.md` — a same-machine reproduction of the "principles are cited but never read" report.
- `to-adopt.md` — decisions on what to adopt, adapt, or drop.
- `harness-load-20261206.md` — load and route results for the four hosts with runnable CLIs.

Raw session transcripts are intentionally excluded. They contain session ids, local absolute paths, and real spend, and are not part of this repository.

## License and upstream

MIT. See `LICENSE` and `NOTICE`.

Adapted from pstack 0.15.51 (commit `ab87fbc`) by Lauren Tan (poteto):
https://github.com/cursor/plugins/tree/main/pstack

The playbooks, principles, verification workflow, and prompting method are adapted from pstack. The wording is condensed for cross-harness use. Cross-harness design was informed by public ports of pstack, including t3-pstack, pstack-claude, and open-pstack; no code or text from those ports is copied here.
