---
name: kickoff
description: Start a project in the harness, or update it. Writes the project's brief from the client's material and an interview, for the lead developer to approve. Once the brief is approved, fits the harness to the project's stack. It interviews the developer on the stack, remodels the project's copy of the harness to it (prunes what does not fit, adapts the rest), sets up the lint configs and the CI workflow, and commits them. Run by the developer only, after /init-harness, in a new session.
disable-model-invocation: true
---

# Kickoff

Run once per project, from the repo root, in a new session after `/init-harness`. Two parts, in this order: the brief, then the stack fit check. The plugin isn't split by stack: the project has the full copy, and the second part remodels it to the project's stack with the developer.

Running it again, after the developer replaced `.claude/skills/web-harness/` with a newer full copy and re-ran `/init-harness`, skips the brief and re-applies the recorded remodel (Re-run, below). It never overwrites project-owned content.

## Before starting

1. If `.project/` is missing, tell the developer to run `/init-harness` and stop.
2. If the SessionStart note says Conductor isn't the active output style, tell the developer to start a new session at the repo root and stop: the rules below rely on Conductor.
3. Check that `node` runs. Stop and say what is missing if not.

## Part 1: the brief

Read [write-brief.md](${CLAUDE_SKILL_DIR}/write-brief.md): it writes `.project/brief.md` and gets the lead developer's approval. With an approved brief, skip it (Re-run).

Part 2 starts only once the brief is approved. If it is waiting for the lead developer, stop here and report (Finish).

## Part 2: the stack fit check

Read [stack-fit.md](${CLAUDE_SKILL_DIR}/stack-fit.md): it detects the stack, interviews the developer on it, and proposes the remodel for approval. Nothing changes until the developer approves it.

Then read [apply.md](${CLAUDE_SKILL_DIR}/apply.md): it remodels the copy and sets up the expected scripts, the CI workflow and the lint configs, from `${CLAUDE_SKILL_DIR}/files/`.

## Commit

1. Run the status command (`pnpm status`, or the one the remodel set).
2. Stage the files by explicit path, the generated `status.md` and `coverage.md` included, and the harness copy: the files the remodel changed.
3. Commit with a message you write and the trailer `Setup: kickoff`. The remodel plan goes in the body: every Prune and Adapt, one line each, so it can be re-applied after the folder is replaced by a newer copy. A `Setup:` commit is allowed on the default branch. Never push.

## App-code changes

The choices may need app-code changes (removing the unused CMS, setting up i18n). They are in the remodel table. Run each after the `Setup:` commit through Conductor's normal change flow: agree the change in chat, then a brief to the `implementer`, the Machine gate and a commit with the trailer `Setup: kickoff`.

## Re-run

With an approved brief:

1. Skip the brief. Offer to revise it: a revision clears both approval fields and needs the lead developer's approval again, so the run stops at Part 1 until then.
2. Read the remodel in the body of the last `Setup: kickoff` commit (`git log --grep='^Setup: kickoff'`). Re-apply it to the copy and report it as such; the new commit carries the whole plan in its body again.
3. Compare the copy with the plan. Ask the developer only about the parts the plan doesn't cover (new in the updated copy), and propose them as in the remodel table.
4. Merge the lint configs and the CI workflow case by case, comparing what the project has with `files/`, for the developer to validate.

## Report

Whenever you stop for the developer (waiting on an install or an answer, or done), report what the run did as one table, not lists: one row per area (the brief, the config answers, the harness copy: what the remodel kept, pruned and adapted, the `package.json` scripts, CI, ESLint, Stylelint, the lint fixes, the app-code changes), with the columns Area, Result (Created, Merged, Unchanged, Skipped or Waiting) and Note. A note says what changed or why nothing did, and may take a sentence or two to explain a problem or a difference from the template: concise and readable. Under the table, one line with what the developer does next.

## Finish

- Brief waiting for approval: say the lead developer approves it in their own session, by running `/kickoff` there; the stack fit check follows once it is approved.
- Done: tell the developer to start a new session at the repo root, so the remodeled copy loads (the plugin loads only at session start), and to start a new session for each new task.
