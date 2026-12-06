---
name: pstack-verify
description: Generate and run a project-local verification skill that drives the real app and captures proof. Use for /pstack-verify, "make a verify skill for this repo", or when a project has no scripted way to prove behaviour.
---

# Verification skill

An agent that can prove its work will run itself to green. An agent that cannot will hand you claims. This skill builds the proof harness for one repo.

Target of the generated skill: an agent that has never seen the app, reading cold, mid-task.

## 1. Interview the repo, not the user

Answer from the codebase. Ask only what cannot be observed.

- **Surface:** what does a user touch? Web UI, CLI/TUI, desktop app, API, mobile app, library. Pick the primary one, note the rest.
- **Launch:** the repo's own documented dev command. Note ports, env vars, seed data, auth, migrations.
- **Drive:** the harness that already exists. Playwright/Cypress, expect scripts, PTY helpers, curl-able endpoints, a debug port. Only invent a recipe when none exists.
- **Observe:** what counts as proof. Screenshot, terminal transcript, response body, log, exit code, row read back from the database.
- **Isolate:** can two instances run side by side? If not, the skill must say so and refuse to double-drive a shared instance.

If the checkout does not build or start, fix that first or report it precisely. A skill written against a broken base teaches wrong steps.

## 2. Scaffold

```bash
pstack verify init <repo> --name <app>
```

This detects the toolchain and writes:

```
<repo>/.pstack/verify-<app>/SKILL.md
<repo>/.pstack/verify-<app>/scripts/verify.sh
<repo>/.pstack/verify-<app>/features/README.md
```

It refuses to overwrite without `--force`. Inspect what it detected before trusting it.

## 3. Fill the gaps by reading code

The generator can find build and test commands. It cannot find your selectors, routes, or data preconditions. Read the routes, commands, menus, and docs, then replace every `TODO(agent)` in the generated `SKILL.md`:

- the exact launch command and the readiness signal (a log line, a prompt, a port that answers);
- a read-only doctor check: process up, right build, port owned by us, auth valid;
- the drive recipe with real selectors and commands from this repo;
- the evidence location and the proof standard;
- the cleanup, which kills only what the run started and never deletes evidence.

Seed a feature map with the top three to five user-facing features: what it is, how a user reaches it, how to drive it, what end state proves it works.

## 4. Prove the skill before handing it over

Run the generated skill end to end once: launch, doctor, drive one mapped feature, capture evidence, clean up. Then confirm the evidence still exists after cleanup.

A generated skill that was never executed is a draft, not a deliverable. Fix what fails, and run cleanup after every failed iteration so processes and ports do not strand.

## 5. Evidence standard

- Exercise the real user path, not an internal setter or a test-only endpoint.
- Capture the action and the resulting state, not only the final screen.
- Verify side effects too: files written, rows inserted, messages sent, exit codes.
- Mocks only where a production boundary already isolates the external system.
- When using a dry-run or test mode, observe what it actually skips. Some dry-runs still touch the network.
- Evidence outlives cleanup. Name the directory in the skill.

## 6. Keep it honest

When the feature map goes stale, re-run this skill in maintenance mode: read the diff since the last update, revisit the changed features, rerun one journey per changed area.

A proof that drives the convenient entry point is incomplete when the map lists others. Never weaken a journey to make it pass. Record the precondition gap under `Gotchas` instead.

## Reply

What the skill can now prove, the command to run it, one real evidence path, and what remains unverified.
