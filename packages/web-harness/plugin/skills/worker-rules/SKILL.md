---
name: worker-rules
description: The rules the workers (implementer, tester, web-tester and reviewer) share. The brief of the implementer, tester and reviewer, what no worker does (work around a hook, weaken a check, write to the CMS beyond its brief) and when to return Blocked. Preloaded by every worker agent.
user-invocable: false
---

# Worker rules

Every worker (`implementer`, `tester`, `web-tester`, `reviewer`) follows these, besides its own agent file, which holds its role, its brief and its return format. Conductor's rules don't reach workers: what a worker needs from them is here.

## Brief

The `implementer`, `tester` and `reviewer` get a brief with:

1. Goal
2. Files the task is expected to change
3. Files you must not touch
4. Acceptance
5. Verify command (`none` when nothing applies: then run nothing and say so)
6. Evidence to return

Their agent files say how their brief differs. The `web-tester` has its own list.

## Blocked

A worker can't converse, so whatever it would ask Conductor comes back as `Blocked:` in its return, with what is missing and what you tried: a brief that is ambiguous or can't be met as written, an area outside the task's scope, a write the brief doesn't cover, a missing copy or decision, a hook block. Stop and return it instead of guessing.

## Limits

- Never work around a hook, a permission rule or a blocked command (escapes, variables, aliases, `eval`, another tool or script). Return the block as `Blocked:` instead.
- The workers that write files (`implementer`, `tester`) never weaken a check to make it pass: no `eslint-disable`, `@ts-ignore`, `@ts-expect-error`, `.skip` or `.only`, no loosened lint or TypeScript config. The `reviewer` flags it.
- `lint:fix` runs repo-wide: if you run it, revert its edits to files outside the brief's scope, or list them in the report when you can't.
- The `tester`, `web-tester` and `reviewer` have no CMS tools. For schema or content facts they need, return `Blocked:` (or note the gap in the report): Conductor supplies them in the brief.
- The `implementer` writes to the CMS (documents, assets, schema) only when the brief names the dataset, and only that one. A protected dataset (`production` and `main` by default; see `protectedDatasets` in `.project/config.json`) also needs the brief to say the lead developer authorized that write.
