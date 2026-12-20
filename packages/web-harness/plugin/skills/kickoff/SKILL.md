---
name: kickoff
description: Start a project in the harness, or update it. Writes the project's brief from the client's material and an interview, for the lead developer to approve. Once the brief is approved, fits the harness to the project's stack. It interviews the developer on the stack, writes the harness fit to .project/harness-fit.md for the lead developer to approve, then fits the project's copy of the harness to it (prunes what does not fit, adapts the rest), writes the config answers, adds the stack facts the README lacks, rewrites the template's placeholders and turns its TODOs into questions, sets up the lint configs and the CI workflow, and commits them. Run by the developer only, after /init-harness, in a new session.
disable-model-invocation: true
---

# Kickoff

Run once per project, from the repo root, in a new session after `/init-harness`. Two parts, in this order: the brief, then the stack fit check. Each ends in a file the lead developer approves: `.project/brief.md` and `.project/harness-fit.md`. The plugin isn't split by stack: the project has the full copy, and the second part fits it to the project's stack with the developer.

Running it again, after the developer replaced `.claude/skills/web-harness/` with a newer full copy and re-ran `/init-harness`, skips the brief and re-applies the approved `.project/harness-fit.md` (Re-run, below). It never overwrites project-owned content.

Questions to the developer follow Conductor's Communication rules.

## Before starting

1. If `.project/` is missing, tell the developer to run `/init-harness` and stop.
2. If the SessionStart note says Conductor isn't the active output style, tell the developer to start a new session at the repo root and stop: the rules below rely on Conductor.
3. Check that `node` runs. Stop and say what is missing if not.
4. A re-run in a project whose `.project/brief.md` or `.project/harness-fit.md` is approved (`approved-by` and `approved` filled) changes an approved setup. Go on only if the developer is a lead developer (matched as in [approval.md](${CLAUDE_SKILL_DIR}/approval.md)) and says an explicit yes in chat to the re-run. Otherwise stop: a lead developer runs it.

## Part 1: the brief

Read [write-brief.md](${CLAUDE_SKILL_DIR}/write-brief.md): it drafts `.project/brief.md` with the developer, then gets the lead developer's approval ([approval.md](${CLAUDE_SKILL_DIR}/approval.md)). With an approved brief, skip it (Re-run).

Part 2 starts only once the brief is approved. If it is waiting for the lead developer, stop here and report (Finish).

## Part 2: the stack fit check

Read [stack-fit.md](${CLAUDE_SKILL_DIR}/stack-fit.md): it detects the stack, interviews the developer on it, and writes the harness fit to `.project/harness-fit.md` for approval. Nothing changes in the project until the lead developer approves it. If it is waiting for the lead developer, stop here and report (Finish).

Then read [apply.md](${CLAUDE_SKILL_DIR}/apply.md): it fits the copy to the stack, writes the config answers into `.project/config.json`, adds the stack facts the README lacks, rewrites the template's placeholders and turns its TODOs into questions, and sets up the expected scripts, the CI workflow and the lint configs, from `${CLAUDE_SKILL_DIR}/files/`.

## Commit

Commit as Conductor's rules say, with the trailer `Setup: kickoff`.

1. The status command is `pnpm status`, or the one the fit set.
2. Stage the generated `status.md` and `coverage.md` and the harness copy: the files the fit changed.
3. The fit is in `.project/harness-fit.md`, so the body needs only the why.

## App-code changes

The choices may need app-code changes (removing the unused CMS, setting up i18n). They are in the `## Consequences` of the ADRs that record the stack choices; a choice with no ADR has its change in the report and agreed in chat. Run each after the `Setup:` commit through Conductor's normal change flow: agree the change in chat, then a brief to the `implementer`, the Machine gate and a commit with the trailer `Setup: kickoff`, which may land on the default branch like every `Setup:` commit. A new session doesn't load this skill: when you start or propose a session for one of these changes, or tell the developer to, its brief says to read this section first (`.claude/skills/web-harness/skills/kickoff/SKILL.md`, App-code changes).

## Re-run

With an approved brief:

1. Skip the brief. Offer to revise it: a revision clears both approval fields and needs the lead developer's approval again, so the run stops at Part 1 until then.
2. Read `.project/harness-fit.md`. If it isn't approved, go to its approval instead.
3. Compare the updated copy with the fit, and its `.project/config.json` bullet with the current `.project/config.json`. Ask the developer only about the parts the fit doesn't cover (new in the copy) and about each value that differs in the bullet, and add the answers to `.project/harness-fit.md`. That edit clears the approval: the run stops until the lead developer approves it again.
4. Once the fit is approved, apply it to the copy once ([apply.md](${CLAUDE_SKILL_DIR}/apply.md)), and report it as a re-apply.
5. Merge the lint configs and the CI workflow case by case, comparing what the project has with `files/`, for the developer to validate.

## Report

Whenever you stop for the developer (waiting on an install or an answer, or done), report what the run did. One table, with short values only: a row per area (the brief, the harness fit, `.project/config.json`, the README, the template's placeholders, the TODO questions, the harness copy: what the fit kept, pruned and adapted, the `package.json` scripts, CI, ESLint, Stylelint, the lint fixes, the app-code changes: those in the stack ADRs and those without one) and the columns Area and Result (Created, Merged, Unchanged, Skipped or Waiting). Under it, a bullet for each area that needs a note: what changed, why nothing did, or a problem or difference from the template, in a sentence or two. Then one line with what the developer does next.

## Finish

- Brief or harness fit waiting for approval: say the lead developer approves it in their own session, by running `/kickoff` there; the stack fit check follows the brief's approval, and applying the fit follows its own.
- Done: tell the developer to start a new session at the repo root, so the fitted copy loads (the plugin loads only at session start), and to start a new session for each new task.
