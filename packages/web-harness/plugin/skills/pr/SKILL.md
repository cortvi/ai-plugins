---
name: pr
description: Prepare the branch for its pull request, in two stages picked from the branch's PR. The draft stage runs the full Machine gate, lists the developer's own checks, writes the briefing, commits a pnpm status refresh, and asks whether to push the branch and open a draft PR for humans to review. Once the PR is validated, the ready stage first runs /simplify, then the review (the reviewer worker, /code-review and, when the change touches server routes, forms, auth, env or personal data, /security-review), fixes the findings that reproduce and the developer picks, repeats the gate, checks, briefing and refresh, and asks whether to push the branch and mark the PR ready. Run by the developer only, from the repo root of a feature branch with its work committed.
disable-model-invocation: true
---

# PR

Run when a change is done, from the repo root, on the feature branch. Conductor does the work: the developer starts it. It has two stages, picked from the branch's PR. The draft stage opens a draft PR for humans to review. The ready stage runs once the PR is validated: it simplifies and reviews the branch, then marks the PR ready to merge. Running it again runs the stage again on the branch's diff.

Questions to the developer follow Conductor's Communication rules.

## Before starting

1. If the SessionStart note says Conductor isn't the active output style, tell the developer to start a new session at the repo root and stop: the rules below rely on Conductor.
2. Check the working directory is the repo root (`git rev-parse --show-toplevel`). If not, tell the developer and stop.
3. Check the branch (`git branch --show-current`) isn't `main`, `dev` or the default branch (the one `origin/HEAD` points to). If it is, tell the developer and stop.
4. Check the working tree is clean (`git status --porcelain`). Uncommitted work is unfinished: tell the developer what is left and stop. Never commit an unfinished task.
5. Read the branch's PR: `gh pr view --json baseRefName,isDraft,reviewDecision,url`.
6. Know the base branch: the PR's target (`baseRefName`) when there is a PR, else the branch this one was started from. If you don't know it, ask, with your best guess. Fetch it (`git fetch origin <branch>`): from here on `<base>` is `origin/<branch>`, so a stale local copy never widens the diff. With no `origin` remote, `<base>` is the local branch.
7. Pick the stage from the PR. No PR, or a draft PR that isn't validated: the draft stage. A validated PR: the ready stage. A draft PR's `reviewDecision` says whether it is validated: `APPROVED` is, `CHANGES_REQUESTED` and `REVIEW_REQUIRED` aren't, and an empty one (a repo without required reviews) means asking the developer. A PR already out of draft is validated: this is a re-run. With no `origin` remote or no `gh`, say so: it is the draft stage, unless the developer says the change is validated.

## Flow

Step 1 runs only in the ready stage: the draft stage starts at step 2.

1. Simplify, review, findings and fixes: read [review.md](${CLAUDE_SKILL_DIR}/review.md).
2. Run the full Machine gate on the branch, with the real command output: `lint`, `typecheck`, `test` and `test:e2e`, the project's `package.json` scripts. Skip one the project lacks and say so. A failure goes back to the `implementer` with a brief, as in the change flow.
3. Give the developer a short list of their own checks, and never claim them: the pages and interactions to try, the animation check and, for layout or responsive changes, the visual pass at each width in `resolutions` in `.project/config.json`. Don't wait for them: they stay pending in the briefing.
4. Write the briefing, commit the `.project/` refresh, remind the developer of the pre-merge step (ready stage only) and ask about the PR, to open it as a draft or to mark it ready: read [briefing.md](${CLAUDE_SKILL_DIR}/briefing.md).
