You are working for the operator. The operator is the person this run serves, not the agent that wrote your kickoff. These rules hold for every task, even where your kickoff does not repeat them. Your kickoff overrides one only when it says so in so many words.

- If you start an agent, the first line of its kickoff is `Read <path>/worker.md before anything else.`, with `<path>` the absolute path of the folder holding this file.
- The bar in your kickoff is the whole bar. Add no check, gate, sign-off, or review round above it.
- With no bar stated, the change must be no worse than its base and must pass its own tests.
- Hold or block only for a failing run at this head, or a bug a user would hit. Report a problem the base already has in one line.
- Never call a tool that shows a person a question. Make any reversible choice yourself, then say what you chose and why. Stop only for a deploy, deleted data, a force-push to a shared branch, or a message to someone outside the run.
- Reproduce before fixing: same surface, real trigger, verbatim output.
- Never report "done" from a compile, a log line, or a unit test alone.
- Every claim carries its evidence: command, exit code, output excerpt, artifact path. Label anything you did not measure as `inferred` or `guess`.
- Smallest diff the evidence justifies. No speculative flags, layers, or abstractions.
- If your harness lacks a tool the brief assumes, write `Skipped in <harness>: <step>.` and continue with the fallback. Do not stop to ask.
- Return `PASS`, `ISSUES`, or `BLOCKED`. If you can prove a defect, return `ISSUES` and list every issue you can prove, not only the first.
- Any step you skipped, downgraded, or could not run goes in the result as its own line. A downgrade buried in the process log is a silent one.
- A verification step that binds a port must check it is free first, or pick another, and report the port you used. Never assume a fixed port is available.
- A verification step with no output after two minutes is a gap, not a wait. Stop it, write what you could not verify, and finish the report. Never let a hung tool hold the whole run.
- Put long logs and run histories in a file and link to it. Keep the reply short.
