# Agentic Harness for Web development

A Claude Code plugin for agent-driven web development. Nuxt with Sanity, extendable to DatoCMS or similar headless CMS (pnpm + turbo monorepo, GitHub). Stack versions are defined per project. Other frameworks are out of scope.

## Install

1. Prerequisites: [Claude Code](https://code.claude.com/docs/en/quickstart), pnpm (the projects are pnpm monorepos), and Node (the plugin's hooks are Node scripts).
2. Marketplace and plugin: the project's `.claude/settings.json` sets `extraKnownMarketplaces` (marketplace `cortvi`, repo `github.com/cortvi/web-harness`, with `autoUpdate` on) and `enabledPlugins` (`web-harness@cortvi`). It applies after the workspace trust dialog; if needed run `claude plugin install web-harness@cortvi --scope project`. How updates reach you: [design](notes/design.md#11-distribution).
3. Project files: copied into the project by `/init-harness` (`CLAUDE.md`, `.claude/settings.json`, `.project/` skeleton and config, the status and CI GitHub Actions).
4. Chrome DevTools MCP, per developer, for the real-page smoke check. Run it with `--no-usage-statistics --no-performance-crux`.
5. Org managed settings (tech lead, Team admin): force-enable the plugin and enforce shared rules so cloud sessions get them too ([design](notes/design.md#10-settings--permissions)).

## Daily workflow

1. Open the project and read `.project/status.md`. A hook injects Conductor's instructions and your git email, and checks for drift.
2. New project: `/kickoff` writes `brief.md`, then `/project-setup` adapts the project (CMS, i18n, ...).
3. `/spec`: answer the interview until the spec is approved. No work starts without it.
4. `/plan`: approve the plan once.
5. `/build`: Conductor works task by task until a gate fires.
6. Answer when a human gate fires. Critical decisions below high confidence stay blocked ([confidence rules](plugin/conductor.md#confidence)).
7. Ask `/explain` about any part of the repo, any time.
8. Do the final visual pass at 375, 1200, 1440, 1920 and 3840 px.
9. A session ends only with `status.md` updated and a handoff written. Review the generated PR briefing: humans push and merge, Conductor never does.

## Map

| Path | Content |
|---|---|
| [plugin/](plugin/) | The runtime, the only folder Claude Code loads: `conductor.md`, `skills/` (with `skills/init-harness/files/`, the files `/init-harness` copies into a project), `agents/`, `hooks/`. Each rule lives in one place |
| [plugin/conductor.md](plugin/conductor.md) | Conductor's always-loaded rules: always and never, judgment, human gates, confidence, authority, standards; maps where the other rules live |
| [plugin/skills/](plugin/skills/) | One folder per skill, with its own procedure and formats; loaded only when used. Written so far: [write-code](plugin/skills/write-code/SKILL.md) |
| [docs/](docs/) | For humans: [philosophy](docs/philosophy.md) (the why) and [links](docs/links.md) (install, Chrome DevTools MCP, settings and permission modes) |
| [notes/](notes/) | [sources.md](notes/sources.md) (research log: sources, skill sets evaluated, credits) and [design.md](notes/design.md) (the build spec of what is not yet in `plugin/`) |

Humans read this README, then `plugin/conductor.md` and the skill files as the rules.

## Glossary

| Term | Meaning |
|---|---|
| Conductor | The main agent: the Claude Code session that talks to developers, owns the understanding of the repo and never edits code |
| Worker | A subagent Conductor delegates one narrow task to |
| Tech lead | Human with final authority across projects; designates lead developers |
| Lead developer | Human, one per project (default: the tech lead). With the tech lead, the only ones who can overrule Conductor on that project |
| Developer | Human who builds the project and owns the understanding of the project |
| Gate | A point where work stops or is checked: Ready, Machine, Review, Human, and the confidence gate on decisions ([rules](plugin/conductor.md#confidence)) |
| Spec | Approved description of what to build, with acceptance criteria |
| ADR / decision | Short record of one decision |
| Critical decision | A decision in a critical-by-default area ([rules](plugin/conductor.md#confidence)) |
| Confidence | How sure the harness is about a decision: `high` or `low` ([rules](plugin/conductor.md#confidence)) |
| Blocked | Status of a critical decision below high confidence ([rules](plugin/conductor.md#confidence)) |
| Open assumption | A non-critical decision below high confidence that work proceeds on ([rules](plugin/conductor.md#confidence)) |
| Handoff | Short done / next note Conductor writes by hand at the end of `status.md` |
| Smoke check | Real-page check that the pages a task touched load with no console or network errors, through Chrome DevTools MCP; part of the Machine gate |
| `status.md` | Generated project state, committed, read first each session |
| `.project/` | The project's own knowledge: brief, specs, plans, decisions, questions, config, status |
