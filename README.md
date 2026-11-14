# Agentic Harness for Web development

A Claude Code plugin for agent-driven web development. Nuxt with Sanity, extendable to DatoCMS or similar headless CMS (pnpm + turbo monorepo, GitHub). Stack versions are defined per project. Other frameworks are out of scope.

## Install

1. Prerequisites: [Claude Code](https://code.claude.com/docs/en/quickstart) v2.1.295 or later (the hooks use `onFailure`), pnpm (the projects are pnpm monorepos), and Node (the plugin's hooks are Node scripts). On WSL, Linux and macOS the PowerShell tool is opt-in; the permission rules cover it either way.
2. Plugin, per developer: `claude plugin marketplace add cortvi/web-agentic-harness`, then `claude plugin install web-harness@cortvi --scope project`. Enabling a plugin in a repo's settings doesn't install it, so do this even if the project already enables it. Then restart Claude Code so the SessionStart hook runs.
3. Project files: `/web-harness:init-harness` copies them into the project (`CLAUDE.md`, `.claude/settings.json`, `.project/` skeleton and config, the status script, the CI GitHub Action). It ends by telling you to restart Claude Code (the settings it writes are read at session start), then run `/kickoff`. The copied `.claude/settings.json` registers the marketplace `cortvi` (with `autoUpdate` on) and enables `web-harness@cortvi`; it applies after the workspace trust dialog. Every commit to the plugin is a new version: updates apply on the next launch or with `/reload-plugins`, and `claude plugin update web-harness@cortvi` updates by hand.
4. Chrome DevTools MCP, per developer, for the real-page smoke check. Keep the server name `chrome-devtools`:
   `claude mcp add chrome-devtools --scope user -- npx chrome-devtools-mcp@latest --no-usage-statistics --no-performance-crux`
5. GitHub repo settings, per project (repo admin): set the merge method to "Create a merge commit" (squash and rebase off), so the branch's commits, with their `Task:`, `Tweak:`, `Setup:` and `Cleanup:` trailers, land on the default branch as they are.
6. Org managed settings (tech lead, Team admin): force-enable the plugin and enforce shared rules so cloud sessions get them too.

## Daily workflow

Plugin skills are invoked as `/web-harness:<skill>`; the bare name works only when no other command uses it. The steps below use the short names.

1. Open the project and read `.project/status.md`: a hook regenerates it at every session start (never edit it). It has no branch, commit or timestamp, so regenerating with no real change leaves git clean. The hook also injects Conductor's instructions, your git email and the local branches that hold a plan. If several plans can continue, Conductor asks which one.
2. New project: `/kickoff` writes `brief.md`, then `/project-setup` adapts the project (CMS, i18n, ...).
3. `/spec`: answer the interview until the spec is approved. Before anything is written, it proposes the branch name and, once you agree (or if the current branch is wrong for the work), switches to it, creating it if needed; the spec records it. No work starts without it; small changes that need no spec go through `/tweak`.
4. `/spec-plan`: the plan copies the spec's branch, and the skill stops if you are on another one; you approve the plan once (the skill isn't `/plan`, which is Claude Code's plan mode). Plans are kept small: one plan is one PR.
5. `/build`: Conductor works task by task until a gate fires (it stops if you are not on the plan's branch). Before each task's commit it runs the Machine gate (lint, typecheck, tests, weakening guard) and puts the real command output in its report. The `tester` runs the real-page smoke check and reports; Conductor reads that report. Each task is its own commit, and Conductor writes every commit message, each with a `Task:`, `Tweak:`, `Setup:` or `Cleanup:` trailer. A commit of your own (no trailer) is flagged as an out-of-harness change and reviewed.
6. Answer when a human gate fires. Critical decisions below high confidence stay blocked ([confidence rules](plugin/conductor.md#confidence)).
7. Ask `/explain` about any part of the repo, any time.
8. When the plan's tasks are done, Conductor asks once for the animation check and, for layout or responsive changes, the final visual pass at 375, 1200, 1440, 1920 and 3840 px. They are listed as pending in the plan's `## Handoff` and the PR briefing until you do them.
9. Conductor writes the handoff in the plan's `## Handoff` when a task completes, you leave or work is interrupted. One PR delivers one plan; a `/tweak` goes into the open plan's PR when it belongs to that work, otherwise it gets its own PR. Run `/pr`: it writes the PR briefing, then deletes the plan's spec and plan and regenerates `status.md` in one `.project/`-only commit (a tweak's own PR has no plan, so nothing is deleted), and reminds you of the pre-merge step. Review the briefing. Just before merging, bring in the default branch, run `pnpm status` (always, not only on a conflict), commit if it changed, push and merge (with a merge commit): humans push and merge, Conductor never does. Other open PRs do the same before they merge, and any conflict in `status.md` is resolved by regenerating, never by picking a side.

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
| Conductor | The main agent: the Claude Code session that talks to developers, owns the understanding of the repo and never edits code (it writes `.project/` records) |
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
| Handoff | Free-text `## Handoff` section of a plan, written by Conductor, for what can't be derived (gotchas, why a choice was made); quoted in `status.md` and deleted with the plan |
| Smoke check | Real-page check that the pages a task touched load with no console or network errors, through Chrome DevTools MCP; run by the `tester`, part of the Machine gate |
| `status.md` | Project state generated by a script (`pnpm status`), committed in the PR itself, never hand-edited; read first each session |
| `.project/` | The project's own knowledge: brief, specs, plans, decisions, questions, config, status |
