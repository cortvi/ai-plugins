# Web Harness

A Claude Code plugin for agent-driven web development: Nuxt with Sanity (or another headless CMS), in a pnpm + turbo monorepo on GitHub. Designed for the [nuxt-sanity-monorepo-boilerplate](https://github.com/cortvi/nuxt-sanity-monorepo-boilerplate); it can be used without it.

## Install

1. Prerequisites: [Claude Code](https://code.claude.com/docs/en/quickstart) v2.1.295 or later, pnpm and Node. `node` must be on the PATH of the environment Claude Code starts from.
2. Plugin: copy `plugin/` into the project as `.claude/skills/web-harness/` (the folder holds `.claude-plugin/plugin.json`) and commit it. After the workspace trust dialog, a new session started at the repo root loads it as the plugin `web-harness`: no marketplace, no settings keys, no per-machine install. The Claude Code app's plugin list doesn't show it.
3. Run `/web-harness:init-harness`. It writes the project files that fit any stack (`CLAUDE.md`, the settings, the `.project/` skeleton and a `status` entry in `package.json` that runs the plugin's scripts), then asks you to start a new session at the repo root.
4. In that session run `/kickoff`. Attach the client's brief document if there is one: it drafts `.project/brief.md` from it and an interview, proposing what is missing for you to validate, and the lead developer approves it. Only then does it ask about the project's stack (language, framework, CMS, styling, tests, lint, CI, hosting) and write the harness fit to `.project/harness-fit.md`, which the lead developer approves too. Then it fits the project's copy of the harness to it, pruning what doesn't fit and adapting the rest, and adds the stack facts the README lacks. The plugin isn't split by stack: any project gets its own harness.
5. MCP servers: install the ones the project needs through the Claude Code app, ideally the service's official plugin.
6. Permission mode: the harness doesn't set one. Pick auto mode yourself in the mode selector under the prompt box (the desktop app remembers it per folder), or put `"permissions": { "defaultMode": "auto" }` in your user `~/.claude/settings.json`. `auto` in a project's `.claude/settings.json` has no effect ([permission modes](https://code.claude.com/docs/en/permission-modes)).
7. GitHub repo setting (admin): merge method "Create a merge commit" only, so each commit's trailers reach the default branch.

### Update

Replace `.claude/skills/web-harness/` with a newer copy of `plugin/` and run `/web-harness:init-harness` again: it updates the settings and the `status` script. Start a new session (Conductor, an output style, switches on or changes only in a new session) and run `/kickoff` again: it re-applies the approved `.project/harness-fit.md` and asks only about the parts new in the copy, which the lead developer approves again.

## Daily workflow

Built: `/init-harness`, `/kickoff`, `/pr`, `/test-effect` and the `write-code` and `worker-rules` skills, which the workers load. Not built yet, don't run them: `/correct`, `/launch-check`.

1. Open a session in the project, a new one for each task.
2. Agree the change in chat. Conductor waits for an explicit yes, and does no change work until the lead developer has approved `.project/brief.md` and `.project/harness-fit.md`.
3. Answer the human gates and questions Conductor raises.
4. When the change is done, commit it and run `/pr` from the repo root, on the change's branch. It runs the full checks, lists yours to do and writes the briefing, then asks whether to push the branch and open a draft PR, with the briefing as its description, for humans to review.
5. Once the draft PR is validated (approved, or you say so), run `/pr` again. It simplifies and reviews the branch, shows the findings it reproduced for you to pick which to fix, runs the full checks again and writes the briefing, then asks whether to push the branch and mark the PR ready. Humans merge, never Conductor.
6. To tune an effect (a shader, an animation) by eye, run `/test-effect <what to tune>`. It adds a temporary control panel, shown on every build except production, with presets you save in the browser and share as JSON files. The panel's code is a workspace package that stays in the harness copy, and your app depends on it; the rest of what it adds is marked. Run `/test-effect apply <effect id>` with the values you chose to write them into the code, or `/test-effect clean <effect id>` to drop the panel: both remove everything it added to your repo.
7. Just before merging, bring in the PR's target branch, run `pnpm status` and commit if it changed.

Hooks guard pushes, `.env` reads, CMS writes and, until the brief and the harness fit are approved, edits outside the setup files. Approve a CMS write or an edit prompt only after the lead developer authorized it in chat.

## Map

| Path | Content |
|---|---|
| [plugin/](plugin/) | The runtime, the only folder Claude Code loads: output style, skills, agents, hooks, scripts |
| [plugin/output-styles/conductor.md](plugin/output-styles/conductor.md) | Conductor's rules, and the definitions of the terms used here |
| [plugin/skills/](plugin/skills/) | One folder per skill |
| [docs/](docs/) | For humans: [philosophy](docs/philosophy.md) and [links](docs/links.md) |
| [tests/](tests/) | Hooks, scripts and plugin file tests. `pnpm install`, then `pnpm test` |
| [notes/](notes/) | Research log, the build spec and tests against a real Claude Code session |
