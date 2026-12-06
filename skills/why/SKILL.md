---
name: why
description: "Use for 'why does X work this way', 'why we picked Y', design rationale, regressions, postmortems, or data-backed thresholds. Returns a cited read on decisions and tradeoffs. Use how for runtime behavior."
disable-model-invocation: true
---

# Why

Answer from the record, not from the code. Code tells you what it does now; the record tells you why it is that way and what was rejected.

## 1. Find the decisions

- `git log --follow -- <path>` on the target. The commit that introduced it is the primary source.
- For each commit that changed the shape (not formatting, not renames), read the message and the PR description.
- Hunt for the rejected alternative: `git log -S"<name>"`, PR and issue titles, design docs, ADRs.
- If the trail is thin, say that before you answer. Never fill the gap with plausible reasoning.

## 2. Read for the decision, not the diff

For each relevant change, extract: what changed, what it replaced, what the author said about why, and what they said they rejected. Quote the author and keep the quote attached to the claim it supports.

## 3. Answer in this shape

- **What it is now** — one sentence.
- **Why it is that way** — the decision, the constraint that forced it, dated and cited (commit SHA, PR number, doc).
- **What was rejected** — the alternatives the record names, and the reason given.
- **What the record does not answer** — say it plainly. An unanswered why is a finding, not a gap to paper over.
- **Confidence** — `cited` for the author's words, `inferred` for your reasoning, `guess` for anything weaker. Never present an inference as a citation.

## Rules

- Never let the current code explain itself. A comment written later is not the original reason.
- One commit is not a trend. Write "this commit", not "the team decided".
- If two sources disagree, show both and say which is later.
- No record at all? Say "no record found for this decision" and stop. Speculating about intent is worse than an empty answer.
