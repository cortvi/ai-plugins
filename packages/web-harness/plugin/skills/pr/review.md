# Simplify, review and fix

This runs only in the ready stage, once the PR is validated: before that, the draft PR is for humans to review. Every command below runs on the branch's diff against the base branch: `<base>...HEAD`. `/simplify`, `/code-review` and `/security-review` are built-ins; run each through the Skill tool.

## Simplify

1. Run `/simplify <base>...HEAD`. It applies its fixes.
2. Read the diff it left (`git diff`) and check every changed file. If it changed anything, run the Machine gate on it, then commit with a message you write and the change's `Task:` trailer (the id is in the branch's earlier commits).

## Review

1. The `web-harness:reviewer` worker. Its brief is the format in its agent file: the goal is the agreed change, the base branch, all files untouchable, the acceptance, Verify `lint`.
2. `/code-review high <base>...HEAD`. Always `high`: without a level it reuses the last one the developer typed. Report only, never `--fix`.
3. `/security-review`, only when the change touches server routes, forms, auth, env or personal data. It needs an `origin` remote and takes no base: it diffs against `origin/HEAD`, origin's default branch ([commands](https://code.claude.com/docs/en/commands#all-commands), [errors](https://code.claude.com/docs/en/errors#security-review-fails-without-origin-head)). Read it first (`git symbolic-ref --short refs/remotes/origin/HEAD`, e.g. `origin/main`). When the base isn't that branch, point `origin/HEAD` at the base, `git remote set-head origin <branch>` (the bare name), so the review covers this branch's diff and not the base's unmerged work. Then run it, and afterwards restore the ref, even when the review failed: `git remote set-head origin <the branch it named>`, or `git remote set-head origin --delete` when it wasn't set. Check it reads as before, and tell the developer if it doesn't. With no `origin`, say so and skip it.

## Findings

1. Collect the findings of all three. The reviewer's pre-existing issues aren't findings: list them for the developer as separate tasks.
2. Reproduce each finding with a command: the check the finding names, or one you write (a failing test, a script, a search). A finding you can't reproduce is dropped. Say in chat how many.
3. Show the reproduced findings as a numbered list: each with `file:line`, the command and its real output, a proposed fix and your confidence. The developer picks which to fix. Zero findings is a valid result.
4. Send each picked fix to the `implementer` with a brief, then the Machine gate and a commit, as in the change flow. A reproduced finding the developer leaves goes in the briefing's Trade-offs.
