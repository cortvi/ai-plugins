# Agentic Harness for Web development

A Claude Code plugin for agent-driven web development. Nuxt with Sanity, extendable to DatoCMS or similar headless CMS (pnpm + turbo monorepo, GitHub). Stack versions are defined per project. Other frameworks are out of scope.

Designed with the [nuxt-sanity-monorepo-boilerplate](https://github.com/cortvi/nuxt-sanity-monorepo-boilerplate) in mind; it can be used without it.

## Install

1. Prerequisites: [Claude Code](https://code.claude.com/docs/en/quickstart) v2.1.295 or later (the hooks use `onFailure`), pnpm (the projects are pnpm monorepos), and Node (the plugin's hooks are Node scripts). On WSL, Linux and macOS the PowerShell tool is opt-in; the permission rules cover it either way.
2. Plugin: nothing to install per developer. The project's `.claude/settings.json` registers the `cortvi` marketplace and enables the plugin, and the plugin loads in a new session after the workspace trust dialog, only in projects that enable it. The app's plugin list doesn't show it. A project from the [boilerplate](https://github.com/cortvi/nuxt-sanity-monorepo-boilerplate) already has these settings; any other project gets them from step 3. Until then, add the two keys to the project's `.claude/settings.json` by hand:

   ```json
   {
     "extraKnownMarketplaces": {
       "cortvi": {
         "source": { "source": "github", "repo": "cortvi/web-agentic-harness" },
         "autoUpdate": true
       }
     },
     "enabledPlugins": {
       "web-agentic-harness@cortvi": true
     }
   }
   ```

3. Project files: `/web-agentic-harness:init-harness` writes them into the project (`CLAUDE.md`, `.claude/settings.json` and `launch.json`, a `.gitignore` entry, the `.project/` skeleton and config, the status and coverage scripts, the CI GitHub Action), merges the agreed ESLint and Stylelint rules into the project's lint config, adds the `status` script and commits it all with a `Setup: init-harness` trailer. It ends by telling you to restart Claude Code (the settings it writes are read at session start); the next step will be `/kickoff` (not built yet). The written `.claude/settings.json` registers the marketplace `cortvi` (with `autoUpdate` on), enables `web-agentic-harness@cortvi` and sets Conductor as the output style; it applies after the workspace trust dialog. Every commit to the plugin is a new version: updates apply on the next launch or with `/reload-plugins`.
4. MCP servers, per developer: install any MCP server the project needs through the app, ideally through the service's official plugin (for example the Sanity plugin for a Sanity project). The `web-tester` checks pages in the app's built-in browser, so it needs no MCP server.
5. GitHub repo settings, per project (repo admin): set the merge method to "Create a merge commit" (squash and rebase off), so the branch's commits, with their `Task:`, `Setup:`, `Cleanup:` and `Reviewed:` trailers, land on the default branch as they are.
6. Org managed settings (tech lead, Team admin): force-enable the plugin and enforce shared rules so cloud sessions get them too.

## Daily workflow

Plugin skills are invoked as `/web-agentic-harness:<skill>`; the bare name works only when no other command uses it. The steps below use the short names. Built so far: `/init-harness` (and the `write-code` skill). Not built yet, so don't try to run them: `/kickoff`, `/pr`, `/cleanup`, `/explain`, `/correct` and `/project-setup`.

1. Open the project and read `.project/status.md` and `.project/coverage.md`: the SessionStart hook regenerates them at every session start (never edit them). They have no branch, commit or timestamp, so regenerating with no real change leaves git clean. The hook also gives Conductor your git email. Conductor is an output style, `web-agentic-harness:Conductor`, set in the project's `.claude/settings.json`; if it is not the active style, the hook says so.
2. New project: `/kickoff` writes `brief.md`, then `/project-setup` adapts the project (CMS, i18n, ...).
3. Agree the change in chat: Conductor restates the outcome and waits for an explicit yes. Big work is broken into smaller changes and PRs; plan it with Claude Code's plan mode. Open a new session for each new task, to keep the context clean.
4. Before the first commit Conductor proposes a branch name and switches to it once you agree; it never commits on `main`, `dev` or the default branch, except a `Setup:` commit. It briefs the `implementer`, the `tester` only when the code needs new tests, and the `web-tester` only when you asked for a visual or interaction check or a check is easier programmatically than by eye. Before each commit it runs the Machine gate (lint, typecheck, tests, weakening scan) and puts the real command output in its report. Conductor writes every commit message; each carries a `Task:`, `Setup:` or `Cleanup:` trailer, except a commit that touches only `.project/`. A commit of your own (no trailer) is listed in `status.md` as an out-of-harness change: Conductor reviews it as if it had been made inside the harness and closes that review with a `Reviewed:` trailer.
5. Answer when a human gate fires. A critical decision not yet settled stays a blocking question; a settled one becomes an ADR in `.project/decisions/`; a non-critical one not settled is built as an assumption in `.project/assumptions/` ([rules](plugin/output-styles/conductor.md#confidence)).
6. Ask `/explain` about any part of the repo, any time.
7. When the change is done, run `/pr`: it runs `/cleanup` (only for a PR into the default branch), then `/simplify`, then the review on the branch (the `reviewer` worker, `/code-review`, and `/security-review` only when the change touches server routes, forms, auth, env or personal data) and fixes the findings. It gives you a short list of checks to do yourself (pages and interactions to try, the animation check and, for layout or responsive changes, the visual pass at the `resolutions` in `.project/config.json`), which stay pending in the briefing until you do them, writes the PR briefing and commits the regenerated `status.md`. Review the briefing.
8. Ask Conductor to open the PR: after you approve the prompts it pushes the branch and runs `gh pr create` into the branch it started from, with the briefing as the description. Humans merge (with a merge commit); Conductor never does. Just before merging, bring in the default branch, run `pnpm status` (always, not only on a conflict) and commit if it changed. Other open PRs do the same before they merge, and any conflict in `status.md` or `coverage.md` is resolved by regenerating.

Hooks block or prompt on the common cases, not every case: they are trust-based, and the rules hold whether or not a hook fires. `shell-guard` denies force pushes, remote deletions, any push to `main`, `dev` or the default branch (the one `origin/HEAD` points to) and reading `.env` files through the shell. `cms-guard` turns a shell command that writes to the CMS (Sanity or DatoCMS CLI) on a protected dataset, or without naming one, into a permission prompt: approve it only after the lead developer authorized the write in chat. The CMS MCP servers have no hook, so for an MCP write the authorization comes in chat before the brief.

## Map

| Path | Content |
|---|---|
| [plugin/](plugin/) | The runtime, the only folder Claude Code loads: `output-styles/` (Conductor), `skills/` (with `skills/init-harness/files/`, the files `/init-harness` writes into a project), `agents/`, `hooks/`, `scripts/` (the Node scripts the hooks run). Each rule lives in one place |
| [plugin/output-styles/conductor.md](plugin/output-styles/conductor.md) | Conductor's rules, an output style: always and never, change flow, judgment, human gates, confidence, authority, standards, the `.project/` record formats; maps where the other rules live |
| [plugin/skills/](plugin/skills/) | One folder per skill, with its own procedure and formats; loaded only when used. Written so far: [write-code](plugin/skills/write-code/SKILL.md) and [init-harness](plugin/skills/init-harness/SKILL.md) |
| [docs/](docs/) | For humans: [philosophy](docs/philosophy.md) (the why) and [links](docs/links.md) (install, settings and permission modes) |
| [tests/](tests/) | Tests of the hooks (`session-start`, `shell-guard`, `cms-guard`) and their shared code, the status and coverage scripts, the plugin files (frontmatter, `hooks.json`, the `init-harness` settings and file table) and the `harness/braces` ESLint rule. From the repo root, after `pnpm install` (the braces tests need ESLint): `pnpm test` runs `node --test tests/` (the folder's `index.js` loads every test file); the braces tests alone: `node --test tests/eslint/braces.test.mjs` |
| [notes/](notes/) | [sources.md](notes/sources.md) (research log: sources, skill sets evaluated, credits), [design.md](notes/design.md) (the build spec: what is not yet in `plugin/`, and why the built parts are as they are) and [tests.md](notes/tests.md) (tests against a real Claude Code session) |

Humans read this README, then `plugin/output-styles/conductor.md` and the skill files as the rules.

## Glossary

| Term | Meaning |
|---|---|
| Conductor | The main agent: the Claude Code session that talks to developers, owns the understanding of the repo and delegates code to workers; it writes `.project/` records, makes only trivial mechanical edits itself and copies and merges the files `/init-harness` writes |
| Worker | A subagent Conductor delegates one narrow task to |
| Tech lead | Human with final authority across projects; designates lead developers |
| Lead developer | Human, one per project (default: the tech lead). With the tech lead, the only ones who can overrule Conductor on that project |
| Developer | Human who builds the project and owns the understanding of the project |
| Gate | A point where work stops or is checked: Machine, Review, Human, and the confidence gate on decisions ([rules](plugin/output-styles/conductor.md#confidence)) |
| ADR | Short record of one critical decision a human settled, in `.project/decisions/` |
| Critical decision | A decision in a critical-by-default area ([rules](plugin/output-styles/conductor.md#confidence)) |
| Settled | A human answer stated without hedging, or a Conductor proposal a human accepted (unless it is big, uncertain or needs testing). Anything less is not settled ([rules](plugin/output-styles/conductor.md#confidence)) |
| Blocked | A critical decision that is not settled: nothing is built on it until the lead developer or the tech lead answers ([rules](plugin/output-styles/conductor.md#confidence)) |
| Open assumption | A non-critical decision that is not settled and work proceeds on, recorded in `.project/assumptions/` ([rules](plugin/output-styles/conductor.md#confidence)) |
| `status.md`, `coverage.md` | Project state and test coverage map generated by scripts (`pnpm status`), never hand-edited; `status.md` is read first each session |
| `.project/` | The project's own knowledge: brief, decisions, questions, assumptions, config, status, coverage |
