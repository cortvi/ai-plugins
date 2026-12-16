# Briefing and PR

## Write the briefing

Write it in chat, not to a file: it becomes the PR description. Draw it from the agreed change, `git diff <base>...HEAD`, the branch's commits, the records the branch added to `.project/` and the open assumptions in `.project/status.md`. In this order:

1. Why: the agreed change.
2. What changed.
3. Scope, including what was deliberately left out.
4. Trade-offs, with the reproduced findings the developer left.
5. Blast radius: indirect consumers, CMS schemas and the queries reading them included.
6. Decisions recorded and open assumptions.
7. Verification: each acceptance criterion with how it was verified, with real command output, and the human checks still pending.

## Commit the status refresh

Run `pnpm status`. If `.project/status.md` or `.project/coverage.md` changed, stage them by explicit path and commit them with a message you write, in a commit that only touches `.project/`. It needs no trailer. Never push here.

## Before merging

Ready stage only. Remind the developer that they do the pre-merge step, not you: bring in `<base>`, run `pnpm status` (always, not only on a conflict), commit if it changed, then merge. A conflict in `status.md` or `coverage.md` is resolved by regenerating, never by picking a side.

## Open the PR

Each stage asks before it pushes. A yes is the developer's request to push (Conductor's push rule). Always push to `origin` and never force-push. With no `origin` remote or no `gh`, say so and skip this: the briefing stays in chat. On a no, stop: the briefing stays in chat too.

Draft stage:

- No PR: ask whether to push the branch and open a draft PR into `<base>`, so humans can review it. On a yes, push, run `gh pr create --draft --base <branch>` (the bare base name) with a short title you write and the briefing as the body, the open assumptions and pending human checks included, and report the PR's URL.
- A draft PR already there: ask whether to push. On a yes, push only, and tell the developer the PR exists and its description is theirs to update with the new briefing.

Ready stage: ask whether to push the branch and mark the PR ready. On a yes, push, run `gh pr ready` (not for a PR already out of draft) and report the PR's URL. Tell the developer its description is theirs to update with the new briefing, and which commits came after the validation (the simplify and fix commits of this run), so reviewers can check them before merging; a repo that dismisses stale approvals needs a new one.
