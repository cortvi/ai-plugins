# Web Harness

A Claude Code plugin for agent-driven web development: Nuxt with Sanity (or another headless CMS), in a pnpm + turbo monorepo on GitHub. Designed for the [nuxt-sanity-monorepo-boilerplate](https://github.com/cortvi/nuxt-sanity-monorepo-boilerplate); it can be used without it.

## Install

1. Prerequisites: [Claude Code](https://code.claude.com/docs/en/quickstart) v2.1.295 or later, pnpm and Node. `node` must be on the PATH of the environment Claude Code starts from.
2. Plugin: copy `plugin/` into the project as `.claude/skills/web-harness/` (the folder holds `.claude-plugin/plugin.json`) and commit it. After the workspace trust dialog, a new session started at the repo root loads it as the plugin `web-harness`: no marketplace, no settings keys, no per-machine install. The Claude Code app's plugin list doesn't show it.
3. Run `/web-harness:init-harness`, then start a new session. It first asks you about the project's stack (language, framework, CMS, styling, tests, lint, CI, hosting) and remodels the project's copy of the harness to it with you, pruning what doesn't fit and adapting the rest, before setting anything up. The plugin isn't split by stack: any project gets its own harness.
4. MCP servers: install the ones the project needs through the Claude Code app, ideally the service's official plugin.
5. GitHub repo setting (admin): merge method "Create a merge commit" only, so each commit's trailers reach the default branch.

### Update

Replace `.claude/skills/web-harness/` with a newer copy of `plugin/`, re-apply the remodel listed in the body of the last `Setup:` commit, and run `/web-harness:init-harness` again. Start a new session: Conductor, an output style, switches on or changes only in a new session.

## Daily workflow

Built: `/init-harness` and the `write-code` skill. Not built yet, don't run them: `/kickoff`, `/pr`, `/cleanup`, `/explain`, `/correct`, `/project-setup`.

1. Open a session in the project, a new one for each task.
2. Agree the change in chat. Conductor waits for an explicit yes.
3. Answer the human gates and questions Conductor raises.
4. When the change is done, run `/pr` and review the briefing.
5. Ask Conductor to open the PR. Humans merge, never Conductor.
6. Just before merging, bring in the default branch, run `pnpm status` and commit if it changed.

Hooks guard pushes, `.env` reads and CMS writes. Approve a CMS write prompt only after the lead developer authorized it in chat.

## Map

| Path | Content |
|---|---|
| [plugin/](plugin/) | The runtime, the only folder Claude Code loads: output style, skills, agents, hooks, scripts |
| [plugin/output-styles/conductor.md](plugin/output-styles/conductor.md) | Conductor's rules, and the definitions of the terms used here |
| [plugin/skills/](plugin/skills/) | One folder per skill |
| [docs/](docs/) | For humans: [philosophy](docs/philosophy.md) and [links](docs/links.md) |
| [tests/](tests/) | Hooks, scripts and plugin file tests. `pnpm install`, then `pnpm test` |
| [notes/](notes/) | Research log, the build spec and tests against a real Claude Code session |
