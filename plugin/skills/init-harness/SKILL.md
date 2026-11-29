---
name: init-harness
description: Set up a project for the web harness, or update it. Writes the fixed project files (CLAUDE.md, .claude/settings.json and launch.json, the .project/ skeleton and config, the status and coverage scripts, the CI workflow), sets up the ESLint and Stylelint configs and commits them. Run by the developer only. Writing .claude/settings.json prompts for approval (protected path).
disable-model-invocation: true
---

# Init harness

Run once per project, from the repo root. Running it again updates the status and coverage scripts and the harness settings, and merges the ESLint and Stylelint configs case by case (comparing what the project has with `files/`) for the developer to validate; it never overwrites project-owned content.

You write the files yourself, then read the diff.
## Before writing

1. Check you are in a git repo, at its root, with a `package.json` and pnpm. Stop and say what is missing if not.
2. Ask the developer, in chat (all together):
   - `techLead`: the tech lead's git email.
   - `leadDeveloper`: the lead developer's git email (default: the tech lead).
   - `roles` (optional): extra people questions and assumptions can be addressed to: a list of `{ "roleType": "copywriter", "identifier": "jane@example.com" }`; `roleType` is required, `identifier`, an email or a name, is optional, and several entries may share a `roleType`. Default `[]`.
   - `protectedDatasets`: the CMS datasets and environments that are protected (default `["production", "main"]`: Sanity's usual production dataset and Dato's usual primary environment; list the project's real ones).
   - `resolutions`: the widths in px of the human visual pass (default: the template's list).
   On a re-run, keep the existing `.project/config.json` and ask only if the developer wants to change it.

## Files

`files/` mirrors the target paths. Copy or merge from `${CLAUDE_SKILL_DIR}/files/`:

| Target | How |
|---|---|
| `.claude/settings.json` | Create it, or merge into the one the project has (the boilerplate ships the plugin keys in it): set the harness keys (`model`, `effortLevel`, `outputStyle`, `permissions.defaultMode`) and the harness variables in `env` without dropping the project's own (`FORCE_AUTOUPDATE_PLUGINS` among them), add the allow, ask and deny rules that are missing (a `git push` or `gh pr create` rule the project has under deny moves to ask), and keep everything else the project has. It is a protected path, so writing it prompts the developer: warn them before you write |
| `.claude/launch.json` | Create if missing: the dev servers the `web-tester` checks against. Adjust the script names and ports to the project. If it exists, keep it |
| `.gitignore` | Add the line `.claude/settings.local.json` if it is not already there. |
| `CLAUDE.md` | Create if missing. If the project already has one, add what it lacks from the template: the sections it lacks (the "Process" and "Code rules" index, "Rule to enforcement", "Project conventions") and the template's bullets missing from the sections it has, adapting the "Project (README.md)" index to the project's README |
| `.project/config.json` | Create if missing, filled with the answers above |
| `.project/decisions/.gitkeep`, `.project/questions/.gitkeep`, `.project/assumptions/.gitkeep` | Create if missing |
| `.project/scripts/status.mjs`, `.project/scripts/coverage.mjs` | Always copy (an update replaces them). Source: `files/.project/scripts/` |
| `package.json` | Add the script `"status": "node .project/scripts/status.mjs && node .project/scripts/coverage.mjs"` at the root if missing |
| `.github/workflows/ci.yml` | See CI |

No `status.md` or `coverage.md`: `pnpm status` generates them.

## CI

A project may have a lint-only `.github/workflows/lint.yml`. `ci.yml` runs lint, typecheck and build, so it replaces `lint.yml`: lint would otherwise run twice.

- No `ci.yml`: create it. If `lint.yml` exists and only runs `pnpm lint`, tell the developer it is superseded and delete it in the same commit after they agree. Leave any other workflow alone.
- `ci.yml` exists: don't overwrite it. Show the developer the difference and merge only what they approve.
- Read `.env.example`: every variable the code needs to build gets a placeholder value in the workflow's `env`; keep the placeholders already there.

## ESLint

Set up the project's ESLint config as its existing config plus the agreed rules it lacks: merge `files/eslint/` as its README says, keeping the existing config's rules except the `'off'` entries that README's step 3 deletes. Then run `pnpm lint:fix` and `pnpm lint`. Send what the fixer leaves to the `web-agentic-harness:implementer` with a brief (Verify: `pnpm lint`); its result goes in the `Setup:` commit. A hit that is necessary (the code is right and the rule can't express it) the implementer reports instead of disabling: the developer decides, and an approved one keeps a disable comment with its reason, through a new brief. Never loosen or disable a rule in the config.

## Stylelint

Set up the CSS rules: merge `files/stylelint/` as its README says. Merge, never overwrite: keep what the scripts and any existing Stylelint config already have. Then run `pnpm lint:fix` and `pnpm lint` again, now covering both, and handle what remains the same way as in ESLint.

## Commit

1. Run `pnpm status`.
2. Stage the files by explicit path, the generated `status.md` and `coverage.md` included.
3. Commit with a message you write and the trailer `Setup: init-harness`. A `Setup:` commit is allowed on the default branch. Never push.

## Finish

Tell the developer to restart Claude Code at the repo root, not a subfolder: `model`, `effortLevel`, `env` and `outputStyle` are read at session start, and the Conductor output style loads only then. The next step will be `/kickoff` (not built yet).
