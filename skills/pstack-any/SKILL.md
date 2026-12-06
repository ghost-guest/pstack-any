---
name: pstack-any
description: Verification-first engineering workflow distilled from pstack, harness-neutral, with an X evidence pipeline and a multi-agent planner. Use when the user names pstack-any or asks for pstack mode; route a non-trivial bug fix, feature, refactor, perf, review, or autonomous run to one playbook, fan it out when it splits cleanly, and finish with real evidence.
---

# pstack-any

Three rules carry the value: go deep before going fast; prove it on the real artifact, never a compile or self-report; one verifiable unit at a time. Two tools make it more than a crib sheet: `scripts/evidence.mjs` ranks what real users report from X into a citable ledger, and `scripts/orchestrate.mjs` turns a task into briefs for swarm / arena / interrogate / verify in whatever harness is running.

Paths below are relative to the directory holding this file.

## Trigger

Named only: `/pstack-any` (Claude Code), `$pstack-any` (Codex), `/skill:pstack-any` (pi), `use pstack-any:` (eta, Alma, CodeBuddy, opencode), or "pstack mode". A different named skill wins.

## First move

1. Restate the goal and the smallest change; state a checkable finish condition.
2. Pick one playbook. If none fits, run `investigation`, then re-route.
3. Read only that section of `references/playbooks.md`; copy its steps into the todo list before the first tool call.
4. Execute one verifiable unit at a time.
5. Verify against its done condition; report evidence, never a proxy.

Re-route when the task changes. Never carry a playbook into a second, unrelated task.

## Routing

|Task|Playbook|Task|Playbook|
|---|---|---|---|
|New or changed behaviour|`feature`|Broken, cause unknown|`bug-fix`|
|Structure changes, behaviour must not|`refactoring`|Measurably slow, cause unknown|`perf-issue`|
|One metric over many attempts|`hillclimb`|A design fork, cheap evidence|`prototype`|
|How it works, why it is like this|`investigation`|Migration must be pixel-exact|`visual-parity`|
|Comparing variants or models|`eval`|Creating or changing a skill|`authoring-a-skill`|
|One PR to merge-ready|`babysit`|A change is ready to land|`opening-a-pr`|
|A verified stack must land|`shipping`|A queue of PRs, build to merge|`autopilot-full`|
|A queue that stops at verified|`autopilot-stack`|Drive to a fixed end|`autonomous-run`|
|Many phases need a plan|`multi-phase-plan`|Resume another session|`session-pickup`|
|Explicit pause or restart|`pause-safely`|Diagnose a live process|`runtime-forensics`|
|Read an existing capture|`trace-forensics`|Stale worktrees fill the disk|`worktree-cleanup`|

## Tools

|Command|What it does|
|---|---|
|`node scripts/route.mjs "<task>"`|task → one playbook + confidence; `--test` runs 16 cases|
|`node scripts/evidence.mjs fetch-user <handle>`|public X timeline (`X_PROXY=` proxy, `--cached` to reuse)|
|`node scripts/evidence.mjs fetch-url <x-url>`|one public post|
|`node scripts/evidence.mjs ingest <file.jsonl>`|evidence from any source|
|`node scripts/evidence.mjs report --topic <t>`|rank and write `references/evidence/x-<t>.md`|
|`node scripts/evidence.mjs best --topic <t>`|print the top claims|
|`node scripts/orchestrate.mjs --mode swarm\|arena\|interrogate\|verify`|brief set + gate for this harness|
|`node scripts/evidence-gate.mjs --plan <p> --evidence <e>`|reject a run missing command, exit code, output, artifact|
|`node scripts/preflight.mjs [--port 8787]`|node, curl, port, harness CLI, headless model trap|
|`node scripts/browser-check.mjs --url <u> --expr "<js>"`|real-browser run: sample, press a key, assert a field grew or changed, fail on console error|
|`node scripts/install.mjs [--yes] [--force]`|link this skill into every agent's skills dir|
|`node scripts/selfcheck.mjs`|package integrity|

If a script cannot run here: do it by hand, write `Skipped in <harness>: <step>.`, keep the evidence bar.

## Evidence gate

Before calling a practice "best", "proven", or "what everyone does":

1. Read `references/best-practices.md` — 20 rules from 29 field sources, each with an evidence id and a strength.
2. Need fresh field data: `evidence.mjs fetch-user|fetch-url`, then `report`. Follow `references/evidence-model.md`.
3. Quote a source id and a strength. `moderate` is a lead, not a finding.
4. Never merge two different measurements into one number, never mix self-reported with measured, and state the coverage gap.
5. No evidence and no time: label it `inferred` or `guess`. Presenting a guess as measured is not allowed.

The gate applies to your own design too. If you cannot show why a step earns its place, cut the step.

## Multi-agent

Plan first, spawn second. `orchestrate.mjs` writes the briefs; the harness spawns them.

|Mode|Shape|Use when|
|---|---|---|
|`swarm`|N workers, one slice each|parallel coverage over separable files or cases|
|`arena`|N candidates, same brief, cross-judge|one wrong shape would poison the artifact|
|`interrogate`|N adversaries, only proven findings survive|a change looks right and you want it broken|
|`verify`|one independent verifier|before you say done|

Every mode:

- Keep slices disjoint or give each worker a worktree; resolve shared writes before spawning, never after.
- Spawn all briefs in one message with an explicit output path each. Every brief opens with `Read <abs>/worker.md before anything else.` and ends with the evidence it returns. Prefer a fresh worker over a resumed one.
- Review every diff and rerun the check yourself. No subagent tool: run sequentially, same bar, say so once.
- After the run: `evidence-gate.mjs`. A missing role is a gap, never a pass.

## Hard rules

- Reproduce before fixing: same surface, real trigger, verbatim output.
- Never "done" from a compile, log line, or unit test alone.
- Smallest diff the evidence justifies; no speculative flags or layers.
- Cite file:line; label every claim measured, inferred, or guess. A claim about what works carries a source id or the label `inferred`.
- Pause for irreversible actions: force-push, deploy, data deletion, sending messages.
- A step this harness cannot do goes back to the parent, never silently skipped.

## Verification gate

1. The project's `verify-*` skill, if present.
2. Real build, test, lint, and a smoke run of the changed path.
3. A focused reproduction of the reported behaviour.

Record command, exit code, output excerpt, artifact path. No verify skill? Offer to generate one (`templates/`); do not block.

## References

- `references/playbooks.md` — 22 workflows, read one section after routing.
- `references/principles.md` — 24 rules, read one when named or one group after a repeated failure.
- `references/best-practices.md` — the 20 rules that survived field evidence; `evidence-model.md` carries the scoring and coverage limits.
- `references/evidence/` — generated ledgers. Regenerate with `evidence.mjs report`, never hand-edit. Absent means "not collected", not "nothing found".
- `adapters/<harness>.md` — tool names and fallbacks. Read only when a tool is rejected.
- `research/x-field-report.md` — the 29-source report behind best-practices.

Never read the original pstack tree at runtime.

## Understanding skills

Six hub skills stay separate; never copy or paraphrase them. Read `~/Desktop/skillHUB/<name>/SKILL.md` in full first:

- **why** (why is it like this) · **how** (how does it run, read-only) · **in-your-own-words** (what I really mean)
- **teach** (must call `how` and `why`) · **reframe** (professional words) · **sharpen** (deeper, not bigger)

These six are one-shot and single-session; never route them through a worker.

## Relationship to poteto-mode

Both coexist. `/poteto-mode` owns its task; do not intercept. `/pstack-any` or "pstack mode" owns this one. If both auto-match, poteto-mode wins. Never copy its files here.

## Reply shape

Lead with what changed. End with: files touched; commands and exit codes; what is not verified; the next step.
