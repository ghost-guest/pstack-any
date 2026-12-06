---
name: pstack-any
description: Verification-first engineering workflow distilled from pstack, harness-neutral. Use only when the user names pstack-any or asks for pstack mode; then route a non-trivial bug fix, feature, refactor, perf, review, or autonomous run to one playbook and finish with real evidence.
---

# pstack-any

One harness-neutral entry skill, distilled from pstack without its 60 companions.

Three rules carry the value: go deep before going fast; prove it on the real
artifact, never a compile or self-report; one verifiable unit at a time.

## Trigger

Use only when named: `/pstack-any` (Claude Code), `$pstack-any` (Codex),
`/skill:pstack-any` (pi), `use pstack-any:` (eta, CodeBuddy, opencode), or
"pstack mode". A different named skill wins.

## First move

1. Restate the goal and the smallest change; state a checkable finish condition.
2. Pick one playbook. If none fits, run `investigation`, then re-route.
3. Read only that section of `references/playbooks.md`; copy its steps into the
   todo list before the first tool call.
4. Execute one verifiable unit at a time.
5. Verify against its done condition; report evidence, never a proxy.

Re-route when the task changes. If a second, unrelated task starts in the same
session, drop the previous playbook and route the new task again from the table;
if it is ambiguous, ask before acting. Never carry a playbook over silently.

## Routing table

|The task is|Playbook|
|---|---|
|Creating or changing a skill|`authoring-a-skill`|
|Driving to a fixed end without stopping|`autonomous-run`|
|A queue of PRs from build to merge|`autopilot-full`|
|A queue that stops at verified, no merge|`autopilot-stack`|
|One PR to merge-ready, or its threads|`babysit`|
|Broken behaviour, cause unknown|`bug-fix`|
|Comparing variants, prompts, or models|`eval`|
|New or changed user-visible behaviour|`feature`|
|One metric to improve over many attempts|`hillclimb`|
|How it works, why it is like this|`investigation`|
|Many PRs or phases need a plan, not code|`multi-phase-plan`|
|A change is ready to land|`opening-a-pr`|
|Explicit pause or restart|`pause-safely`|
|Measurably slow, cause unknown|`perf-issue`|
|A design decision needs throwaway evidence|`prototype`|
|Structure changes, behaviour must not|`refactoring`|
|A live process must be diagnosed|`runtime-forensics`|
|Resuming another session's work|`session-pickup`|
|A verified stack must land|`shipping`|
|A capture already exists and must be read|`trace-forensics`|
|A migration must be pixel-exact|`visual-parity`|
|Stale worktrees or caches fill the disk|`worktree-cleanup`|

## References

- `references/playbooks.md`: 22 workflows, read one section after routing.
- `references/principles.md`: 24 rules; read one when named, or one group after
  a repeated failure or a design tradeoff.
- `references/x-evidence.md`: field evidence from X and public sources with
  source ids and strength labels. Read it before claiming a workflow is proven.
  Skip silently if the file is absent.
- `<pstack home>/adapters/<harness>.md`: tool names, install path, fallbacks.
  Read only when a tool is rejected or missing. `<pstack home>` is the package
  root (`bin/..`), or `PSTACK_HOME` when set.

Never read the original pstack tree at runtime.

## Understanding and alignment

Six understanding skills ship in this package as verbatim upstream copies.
Never edit or paraphrase them. Read the named `SKILL.md` in full before using
it.

|The user says|Skill|Read|
|---|---|---|
|Why is it like this, why was Y chosen|**why**|`<pstack home>/skills/why/SKILL.md`|
|How does X run, where does this belong|**how**|`<pstack home>/skills/how/SKILL.md`|
|This is what I am really trying to do|**in-your-own-words**|`<pstack home>/skills/in-your-own-words/SKILL.md`|
|Teach me this properly|**teach**|`<pstack home>/skills/teach/SKILL.md`|
|What are the professional words for this|**reframe**|`<pstack home>/skills/reframe/SKILL.md`|
|Make this task deeper, not bigger|**sharpen**|`<pstack home>/skills/sharpen/SKILL.md`|

Read the package copy first. If it is absent, fall back to the installed hub
copy at `<hub>/<name>/SKILL.md` (`PSTACK_HUB` when set). If both are absent,
say "该技能未安装" explicitly; never skip the route silently.

- `teach` must call `how` and `why`; never "explain it directly".
- `why` quotes the author, labels inference, and names what the record cannot
  answer.
- `how` is read-only; with no read-only worker, explore in the main thread and
  say so.
- These six are one-shot and single-session; never route them through a worker.

Deterministic checks: `pstack route --test --check-paths` (understanding skills) and
`pstack route --playbook --test` (playbooks).

## Hard rules

- Reproduce before fixing; same surface, real trigger, verbatim output.
- Never "done" from a compile, log line, or unit test alone.
- Smallest diff the evidence justifies; no speculative flags or layers.
- Cite file:line; label each claim measured, inferred, or guess.
- Pause for irreversible actions: force-push, deploy, data deletion, sending
  messages.
- Unrun means "not verified". Missing tool: use the adapter fallback, write
  `Skipped in <harness>: <step>.`, continue.

## Verification gate

1. The project's `verify-*` skill, if present.
2. Real build, test, lint, and a smoke run of the changed path.
3. A focused reproduction of the reported behaviour.

Record command, exit code, output excerpt, artifact path. No verify skill? Offer
to generate one; do not block.

## Delegation

Spawn a worker only for clean splits, context floods, or a second opinion. Brief:
goal; owned slice and files not to touch; checkable finish; evidence to return;
absolute paths. Review its diff and rerun the check. No worker tool: run
sequentially, same evidence bar.

## Relationship to poteto-mode

Both coexist.

- `/poteto-mode` owns that task; do not intercept.
- `/pstack-any` or "pstack mode" owns this one.
- If both auto-match, poteto-mode wins. This is the portable fallback.
- Never copy poteto-mode files here.

## Reply shape

Lead with what changed. End with: what changed; files touched; commands and exit
codes; what is not verified and the next step.
