---
name: pstack-pulse
description: Read real usage signal about a tool, skill, or technique from X and GitHub, separate evidence from hype, and turn it into an adoption decision. Use for /pstack-pulse, "what do people say about X", or before adopting a new agent tool.
---

# Signal to decision

The goal is not a summary of posts. It is a decision: adopt, adapt, or skip, plus the smallest configuration that captures the proven part.

## 1. Collect

```bash
pstack pulse "<topic>" --source all --limit 50
```

It writes a timestamped directory under `~/.pstack/pulse/` with the raw responses and a `digest.md`. Read the digest, not the raw JSON, unless a specific claim needs checking.

Sources:

- **X** needs `X_BEARER_TOKEN`. Without it the tool says so and skips X. Never invent posts.
- **GitHub** works without a token, but rate limits are low. Set `GITHUB_TOKEN` for repeated runs.
- **Manual** input: `pstack pulse "<topic>" --from <file.json>` ingests an export or hand-collected posts in the documented shape.

## 2. Classify every claim

Put each useful statement in one bucket:

| Bucket | Test |
| --- | --- |
| Recurring, independent | Three or more unrelated users report the same effect |
| Single report | One user, one setup, no corroboration |
| Vendor claim | Author or seller of the thing, without a runnable artifact |
| Reproduced locally | You ran it and saw the effect |

Only the first and last buckets justify changing a default. Say which bucket every recommendation came from.

## 3. Extract the shape of the evidence

- **What works repeatedly:** the workflow, setting, or prompt pattern multiple people report as effective.
- **What breaks repeatedly:** setup friction, context cost, conflicts with other skills, model-specific failures.
- **What is harness-specific:** Cursor-only tooling, Claude-only subagents, features that do not exist elsewhere.
- **What is unmeasured:** enthusiasm without a number, a demo without a repo, a benchmark without a baseline.

## 4. Write the adoption brief

Six sections, short:

1. **Decision:** adopt / adapt / skip, one line.
2. **Why:** the two or three strongest signals, each with a link, a date, and its bucket.
3. **Minimal configuration:** the smallest set of skills, settings, or prompts that captures the proven value.
4. **What to ignore:** hype, vendor claims, and features that do not apply to this harness.
5. **Local test:** one command or one small task that would confirm the benefit here.
6. **Risks:** context cost, licence, maintenance, lock-in.

## Rules

- A link with no date is weak evidence. Prefer recent posts and note the date.
- Quote at most one short phrase per claim. Paraphrase the rest.
- Do not treat stars, likes, or reposts as proof of quality. They measure attention.
- If X is unreachable, say `X not read: <reason>` and continue with the sources you do have.
- Never let a pulse run install or execute third-party code by itself. Collect and decide first.
