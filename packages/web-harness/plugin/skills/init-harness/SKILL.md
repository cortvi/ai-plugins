---
name: init-harness
description: Deploy the harness into a project, or update it. Writes the files that fit any stack (CLAUDE.md, .claude/settings.json and launch.json, the .project/ skeleton and config, the status script in package.json) and commits them. Run by the developer only; the next step is a new session and /kickoff. Writing .claude/settings.json prompts for approval (protected path).
disable-model-invocation: true
---

# Init harness

Run once per project, from the repo root. It is a plain deploy: it knows nothing about the project's stack. `/kickoff`, in a new session, writes the brief and fits the harness to the stack. Running it again, after the developer replaced `.claude/skills/web-harness/` with a newer full copy, updates the harness settings and the `status` script; it never overwrites project-owned content. When `.project/harness-fit.md` exists, it follows it: a settings rule or a `CLAUDE.md` bullet or section the fit prunes is not added back, and what it adapts is not overwritten.

You write the files yourself, then read the diff. Conductor isn't loaded in this session, so never rely on it.

## Before writing

1. Check you are in a git repo, at its root, and that `node` runs (the hooks and the status and coverage scripts use it). Stop and say what is missing if not.
2. A re-run in a project whose `.project/brief.md` or `.project/harness-fit.md` is approved (`approved-by` and `approved` filled) changes an approved setup. Go on only if the developer's git email (`git config user.email`) is in the `leadDeveloper` list of `.project/config.json` and they say an explicit yes in chat to the re-run. Otherwise stop: a lead developer runs it.
3. Ask the developer in chat, all together:
   - Their git email: run `git config --show-origin user.email` and show the email and where it comes from. Commits carry it, and `/kickoff` matches the lead developer's approval against it, so it must be the one they use for this project: a work project takes the work email, not a personal one. If it isn't, or it is unset, they set it before you commit: for this repo (`git config user.email <email>`), or for every repo in a folder (an `includeIf "gitdir/i:<folder>/"` rule in their global git config).
   - `techLead`: the git emails of the tech leads, a list of one or more.
   - `leadDeveloper`: the git emails of the lead developers, a list of one or more (default: the `techLead` list). Any one of a list acts in that role.
   - `roles`: the people questions and assumptions can be addressed to, a list of `{ "roleType": "designer", "identifier": "jane@example.com" }`; `roleType` is required, `identifier`, an email or a name, is optional, and several entries may share a `roleType`. The defaults are `designer` (the UI/UX designer) and `client`: ask for the `identifier` of each, which stays without one when left blank. Extra roles (a `copywriter`, say) stay possible: ask if there are any.

   Follow up on what stays unclear. On a re-run, keep the existing `.project/config.json` and ask only if the developer wants to change it.

## Files

`files/` mirrors the target paths. Copy or merge from `${CLAUDE_SKILL_DIR}/files/`:

| Target | How |
|---|---|
| `.claude/settings.json` | Create it, or merge into the one the project has: set the harness key `outputStyle` and the harness variables in `env` without dropping the project's own, add the allow, ask and deny rules that are missing (a `git push`, `gh pr create` or `gh pr ready` rule the project has under deny moves to ask), and keep everything else the project has. |
| `.claude/launch.json` | Create if missing: the template of the dev servers the `web-tester` checks against, as it is. If it exists, keep it |
| `.gitignore` | Add the line `.claude/settings.local.json` if it is not already there. |
| `CLAUDE.md` | Create if missing. If the project already has one, add what it lacks from the template: the sections it lacks (the "Process" and "Code rules" index, "Rule to enforcement", "Project conventions") and the template's bullets missing from the sections it has. Either way, a bullet that points to a README section is added only if the README has that section, pointed at the heading the README uses |
| `.project/config.json` | Create if missing, filled with the answers above. The other keys keep the template's defaults: `/kickoff` sets `protectedDatasets`, `resolutions` and `expectedScripts` |
| `.project/decisions/.gitkeep`, `.project/questions/.gitkeep`, `.project/assumptions/.gitkeep` | Create if missing |
| `package.json` | Add the script `"status": "node .claude/skills/web-harness/scripts/status/index.mjs && node .claude/skills/web-harness/scripts/coverage/index.mjs"` at the root if missing. No `package.json`: skip it and report; `/kickoff` settles where the command lives |

No `status.md` or `coverage.md`: the status command generates them.

## Commit

1. Run the status command (`pnpm status`, or, when there is no `package.json`, `node .claude/skills/web-harness/scripts/status/index.mjs` and then `node .claude/skills/web-harness/scripts/coverage/index.mjs`). If it fails, stop before staging and commit nothing: `pnpm` installs before it runs a script, and the install's own scripts (`prepare`, `postinstall`) often fail until the project's env files are filled. Show the developer the real output, tell them it most likely needs the env files (e.g. a `.env` beside each `.env.example`) filled so `pnpm install` succeeds, and to re-run `/init-harness` once it does: the files written stay, and the re-run keeps them. Never read, create or edit `.env` files: the developer does.
2. Stage the files by explicit path, the generated `status.md` and `coverage.md` included, and the harness copy: the whole `.claude/skills/web-harness/` when it isn't tracked yet (first setup), else the files that changed in it.
3. Commit with a message you write and the trailer `Setup: init-harness`. Git reads trailers only from the message's last paragraph: keep it in one block with any other trailer (`Co-Authored-By:` included), with no blank line between them. A `Setup:` commit is allowed on the default branch. Never push.

## Report

Report what the run did as one table, not lists: one row per area (`.claude/settings.json`, `.claude/launch.json`, `CLAUDE.md`, `.project/`, the `package.json` script, the harness copy), with the columns Area, Result (Created, Merged, Unchanged, Skipped or Waiting) and Note. A note says what changed or why nothing did, and may take a sentence or two to explain a problem or a difference from the template: concise and readable. When the status command failed, add a `Commit` row with the result Waiting and the reason in its note. Under the table, one line with what the developer does next.

## Finish

Tell the developer to start a new Claude Code session at the repo root, not a subfolder, and run `/kickoff` there. The plugin, `env`, `outputStyle` and the Conductor output style load only at session start, and you can't run `/reload-plugins`. On a re-run, say the same: `/kickoff` re-applies the fit to the newer copy.

Do no further work in this session: refuse any request, whatever it is, until the new session.
