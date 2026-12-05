---
name: init-harness
description: Set up a project for the harness, or update it. Interviews the developer on the project's stack and remodels the project's copy of the harness to it (prunes what doesn't fit, adapts the rest), then writes the fixed project files (CLAUDE.md, .claude/settings.json and launch.json, the .project/ skeleton and config, the status and coverage scripts, the CI workflow), sets up the lint configs and commits them. Run by the developer only. Writing .claude/settings.json prompts for approval (protected path).
disable-model-invocation: true
---

# Init harness

Run once per project, from the repo root. The plugin isn't split by stack: the project has the full copy, and this skill remodels it to the project's stack with the developer. Running it again updates the status and coverage scripts and the harness settings, and merges the lint configs case by case (comparing what the project has with `files/`) for the developer to validate; it never overwrites project-owned content.

You write the files yourself, then read the diff.

## Before writing

Nothing is written until the remodel is approved (step 5).

1. Check you are in a git repo, at its root, and that `node` runs (the hooks and the `.project/` scripts use it). Stop and say what is missing if not.
2. Detect the stack. Read the repo: manifests and lockfiles of any language, framework and CMS configs, style, lint and format configs, test setup, CI workflows, Dockerfile and hosting config, `.env.example`, the README. An empty or new project has nothing to detect: the developer's answers are the stack.
3. Interview the developer in chat, all together, with the stack the project uses or will use: language and runtime, framework, package manager and monorepo tool, CMS or data backend, styling, tests, lint and format, CI, hosting and deployment, and anything else that shapes how code is written here. Give each question its best guess from step 2 (or "not found"). In the same message ask:
   - `techLead`: the tech lead's git email.
   - `leadDeveloper`: the lead developer's git email (default: the tech lead).
   - `roles` (optional): extra people questions and assumptions can be addressed to: a list of `{ "roleType": "copywriter", "identifier": "jane@example.com" }`; `roleType` is required, `identifier`, an email or a name, is optional, and several entries may share a `roleType`. Default `[]`.
   - `protectedDatasets`, only if the project keeps a CMS or data backend with protected environments: the datasets and environments that are protected (default by the one found: Sanity `["production"]`, Dato `["main"]`, both or unclear `["production", "main"]`; list the project's real ones).
   - `resolutions`, only if the project keeps a web UI: the widths in px of the human visual pass (default: the template's list).

   Follow up on what stays unclear. On a re-run, keep the existing `.project/config.json` and ask only if the developer wants to change it.
4. Compare the answers with what each part of the harness copy, `.claude/skills/web-harness/`, assumes. Find the assumptions by reading the copy, not from memory: the output style, the agents, the skills and their topic files (`write-code` and the rest), the hooks and their scripts (`cms-guard` and the rest), and under `skills/init-harness/files/` the project files (the `CLAUDE.md` template, `settings.json`, `launch.json`, the CI workflow, the lint configs, the `.project/` scripts and config). A part that names a technology, a command (`pnpm lint`), a tool or a file the project doesn't use is a mismatch, and so is every reference to one.
5. Propose the remodel as one table (Part, Assumes, Action, Change) plus a line on what stays as is. The harness becomes the project's harness, web or not. Each part gets one action:
   - Keep: it fits.
   - Prune: it doesn't apply. Remove the part and every reference to it (agent lines, index entries in the `CLAUDE.md` template, `settings.json` rules, `launch.json` servers, CI placeholders, the briefs' Verify commands). E.g. the DatoCMS parts on a Sanity project; the Vue, SCSS and GSAP topics, the Stylelint step and the visual pass on a Python server.
   - Adapt: it applies differently. Rewrite it for the project, merging with what is there. E.g. the lint, typecheck and test commands in briefs and CI, the CI provider's workflow, the dev servers in `launch.json`, a code-rules topic for the project's language. Base new rules on the project's own configs and code, and have the developer decide the ones that are a matter of taste.

   The developer approves the plan, and each non-obvious change (a rule written for the language, a guard or a check removed), before anything is written. Then edit the copy, and continue with the remodeled copy: follow it instead of the defaults below, skipping the steps it removed. If everything fits, say so and go on.

   List every action that isn't Keep in the body of the `Setup:` commit, so it can be re-applied after the folder is replaced by a newer copy. On a re-run the stack step runs too: the remodel in the body of the last `Setup:` commit that the copy still has is reported, not redone; any it lost (the folder was replaced) is offered again; a changed stack gets a new plan.

## Files

`files/` mirrors the target paths. Copy or merge from `${CLAUDE_SKILL_DIR}/files/`, as the approved remodel left them: skip a row it pruned, and for one it adapted write the adapted version:

| Target | How |
|---|---|
| `.claude/settings.json` | Create it, or merge into the one the project has: set the harness keys (`outputStyle`, `permissions.defaultMode`) and the harness variables in `env` without dropping the project's own, add the allow, ask and deny rules that are missing (a `git push` or `gh pr create` rule the project has under deny moves to ask), and keep everything else the project has. If it still has `enabledPlugins` or `extraKnownMarketplaces` entries for `web-harness`, tell the developer they are obsolete with the in-repo copy and remove them only if they agree. It is a protected path, so writing it prompts the developer: warn them before you write |
| `.claude/launch.json` | Create if missing: the dev servers the `web-tester` checks against. Adjust the servers, script names and ports to the project. If it exists, keep it |
| `.gitignore` | Add the line `.claude/settings.local.json` if it is not already there. |
| `CLAUDE.md` | Create if missing. If the project already has one, add what it lacks from the template: the sections it lacks (the "Process" and "Code rules" index, "Rule to enforcement", "Project conventions") and the template's bullets missing from the sections it has. Either way, a bullet that points to a README section is added only if the README has that section, pointed at the heading the README uses |
| `.project/config.json` | Create if missing, filled with the answers above |
| `.project/decisions/.gitkeep`, `.project/questions/.gitkeep`, `.project/assumptions/.gitkeep` | Create if missing |
| `.project/scripts/status/`, `.project/scripts/coverage/`, `.project/scripts/shared/` | Always copy the three folders whole (an update replaces them). Source: `files/.project/scripts/` |
| `package.json` | Add the script `"status": "node .project/scripts/status/index.mjs && node .project/scripts/coverage/index.mjs"` at the root if missing. For each script in `EXPECTED_SCRIPTS` (`status/checks/package-scripts.mjs`) that the root lacks, add one that does nothing while no package defines it and runs it once one does. With a `turbo.json`: `"<name>": "turbo run <name>"`, and the task in `turbo.json` if missing (turbo succeeds when no package has the script, but fails on a task `turbo.json` lacks), mirroring the project's existing tasks (e.g. `dependsOn`, `cache`), `{ "cache": false }` otherwise. A pnpm workspace without turbo: `"<name>": "pnpm -r --if-present run <name>"`. A single package: report it, don't add. No `package.json`, or another package manager: the remodel says where the scripts live (the project's task runner) and which command replaces `pnpm status` and the others wherever the copy names them |
| `.github/workflows/ci.yml` | See CI |

No `status.md` or `coverage.md`: the status command generates them.

## CI

The workflow the remodel left, for the project's CI provider, language and commands; the rules below are written for the default `ci.yml`. A project may have a lint-only `.github/workflows/lint.yml`. `ci.yml` runs lint, typecheck and test, so it replaces `lint.yml`: lint would otherwise run twice.

- No `ci.yml`: create it. If `lint.yml` exists and only runs `pnpm lint`, tell the developer it is superseded and delete it in the same commit after they agree. Leave any other workflow alone.
- `ci.yml` exists: don't overwrite it. Show the developer the difference and merge only what they approve.
- Read `.env.example`: every variable the code needs for lint, typecheck and tests gets a placeholder value in the workflow's `env`; keep the placeholders already there.

## ESLint

Skip it if the remodel pruned it. Another linter or language: the remodel's lint step follows the same pattern (the agreed rules added to the project's config, the fixer, then the check, what is left to the `implementer`). Set up the project's ESLint config as its existing config plus the agreed rules it lacks: merge `files/eslint/` as its README says, keeping the existing config's rules except the `'off'` entries that README's step 3 deletes. Then run `pnpm lint:fix` and `pnpm lint`. Send what the fixer leaves to the `web-harness:implementer` with a brief (Verify: `pnpm lint`); its result goes in the `Setup:` commit. A hit that is necessary (the code is right and the rule can't express it) the implementer reports instead of disabling: the developer decides, and an approved one keeps a disable comment with its reason, through a new brief. Never loosen or disable a rule in the config.

## Stylelint

Skip it if the remodel pruned it. Set up the CSS rules: merge `files/stylelint/` as its README says. Merge, never overwrite: keep what the scripts and any existing Stylelint config already have. Then run `pnpm lint:fix` and `pnpm lint` again, now covering both, and handle what remains the same way as in ESLint.

## Commit

1. Run the status command (`pnpm status`, or the one the remodel set).
2. Stage the files by explicit path, the generated `status.md` and `coverage.md` included, and the harness copy: the whole `.claude/skills/web-harness/` when it isn't tracked yet (first setup), else the files the remodel changed.
3. Commit with a message you write, the remodel in its body (every Prune and Adapt, one line each), and the trailer `Setup: init-harness`. A `Setup:` commit is allowed on the default branch. Never push.

## Report

Whenever you stop for the developer (waiting on an install or an answer, or done), report what the run did as one table, not lists: one row per area (`.claude/settings.json`, `.claude/launch.json`, `CLAUDE.md`, `.project/`, the `package.json` scripts, CI, ESLint, Stylelint, the lint fixes, the harness copy: what the remodel kept, pruned and adapted), with the columns Area, Result (Created, Merged, Unchanged, Skipped or Waiting) and Note. A note says what changed or why nothing did, and may take a sentence or two to explain a problem or a difference from the template: concise and readable. Under the table, one line with what the developer does next.

## Finish

Tell the developer to restart Claude Code at the repo root, not a subfolder: `env` and `outputStyle` are read at session start, and the Conductor output style loads only then. The next step will be `/kickoff` (not built yet).
