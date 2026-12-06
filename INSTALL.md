# Install

## Requirements

- bash 3.2 or newer (macOS default is fine)
- `python3`, `jq`, `curl`
- this hub at `~/Desktop/skillHUB`, or `PSTACK_HUB=<dir>`

## One command

```bash
cd ~/Desktop/skillHUB
./.plugins/pstack-any/bin/pstack install
```

What it does:

1. copies the three skills from `.plugins/pstack-any/skills/` to the hub root;
2. links each one into `claude`, `codex`, `pi`, `agents`, `codebuddy`, `opencode`;
3. symlinks `~/.local/bin/pstack` to this CLI;
4. refreshes `manifest.json` when `skillhub` is present.

Preview without writing:

```bash
./.plugins/pstack-any/bin/pstack install --dry-run
```

Install for some harnesses only:

```bash
./.plugins/pstack-any/bin/pstack install --agents claude,codex
```

## What is installed

| Skill | Purpose |
| --- | --- |
| `pstack-any` | entry: routing, hard rules, 22 playbooks, principles index |
| `pstack-verify` | generate and run a project-local `verify-<app>` skill |
| `pstack-pulse` | read X / GitHub signal and write an adoption brief |

The six understanding skills (`why`, `how`, `in-your-own-words`, `teach`, `reframe`, `sharpen`) are **not in this package**. They already live in the hub root and are linked to every harness. `pstack-any` routes to the hub originals by absolute path. Do not copy them.

## Verify the install

```bash
pstack status          # hub copy and per-harness link state
pstack doctor          # broken links, drift, PATH, X token
pstack route --test    # six trigger sentences -> six skills
./skillhub doctor      # hub-wide broken links and stray real dirs
```

Open a new agent session after installing. Skills are loaded at session start.

## Per-harness notes

See `adapters/<harness>.md` for the tool, subagent, todo, model, and hook mapping. The short version:

- Claude Code and eta have subagents; use them.
- Codex has `spawn_agent`; pass an explicit "do not edit" brief for read-only work.
- pi, CodeBuddy, and opencode have no confirmed subagent tool; run sequentially and keep the same evidence bar.
- `how` is the only skill that needs a read-only subagent. Where none exists, explore in the main thread and say so.

## Uninstall

```bash
pstack uninstall                 # all harnesses
pstack uninstall pi codebuddy    # or just these
```

The hub copies are left in place. Delete them only after `./skillhub unlink` removes every link.

## Updating

Edit the mother copy under `.plugins/pstack-any/skills/`, then:

```bash
pstack sync
```

`sync` overwrites the hub copies, repairs every existing agent link, refreshes
`manifest.json`, and then runs `diff -rq` on each skill. Success looks like:

```text
sync: ok (3 skills, source == hub)
```

Preview without writing:

```bash
pstack sync --dry-run
```

`install` is idempotent: an existing hub copy is replaced in place, no backup
directory is created. If you want a manual safety copy, make one before running
`sync`; the tool no longer does it for you.

## `hub/.replaced/`

Historical copies moved aside by the hub tooling. It is not read by any agent.
Keep at most one, or delete it once the current install is verified.
