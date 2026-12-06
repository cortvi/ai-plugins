---
name: pr
description: Prepare the branch for its pull request. Runs /simplify, then the review (the reviewer worker, /code-review and, when the change touches server routes, forms, auth, env or personal data, /security-review), fixes the findings that reproduce and the developer picks, runs the full Machine gate, lists the developer's own checks, writes the briefing, commits a pnpm status refresh, and asks whether to push the branch and open the PR. Run by the developer only, from the repo root of a feature branch with its work committed.
disable-model-invocation: true
---

# PR

Run when a change is done, from the repo root, on the feature branch. Conductor does the work: the developer starts it. Running it again runs the whole flow again on the branch's diff.

Questions to the developer follow Conductor's Communication rules.

## Before starting

1. If the SessionStart note says Conductor isn't the active output style, tell the developer to start a new session at the repo root and stop: the rules below rely on Conductor.
2. Check the working directory is the repo root (`git rev-parse --show-toplevel`). If not, tell the developer and stop.
3. Check the branch (`git branch --show-current`) isn't `main`, `dev` or the default branch (the one `origin/HEAD` points to). If it is, tell the developer and stop.
4. Check the working tree is clean (`git status --porcelain`). Uncommitted work is unfinished: tell the developer what is left and stop. Never commit an unfinished task.
5. Know the base branch: the branch this one was started from. If you don't know it, ask, with your best guess.

## Flow

1. Simplify, review, findings and fixes: read [review.md](${CLAUDE_SKILL_DIR}/review.md).
2. Run the full Machine gate on the branch, with the real command output: `lint`, `typecheck`, `test` and `test:e2e`, the project's `package.json` scripts. Skip one the project lacks and say so. A failure goes back to the `implementer` with a brief, as in the change flow.
3. Give the developer a short list of their own checks, and never claim them: the pages and interactions to try, the animation check and, for layout or responsive changes, the visual pass at each width in `resolutions` in `.project/config.json`. Don't wait for them: they stay pending in the briefing.
4. Write the briefing, commit the `.project/` refresh, remind the developer of the pre-merge step and ask about opening the PR: read [briefing.md](${CLAUDE_SKILL_DIR}/briefing.md).
