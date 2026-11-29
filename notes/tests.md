# Tests

Tests of the harness against a real Claude Code session. Each result is recorded here with its date and Claude Code version, then moved into the part it settles (`design.md` while the part is unbuilt, its plugin file once built).

Testbed: a copy of the boilerplate at `V:\works\lab\stack\harness-testbed`, its own git repo. It loads the plugin from GitHub through its `.claude/settings.json` (the boilerplate's), so a test runs what is pushed to `main`: push the change under test first.

## Open

| # | Test | Settles | Phase |
|---|---|---|---|
| 1 | Topic files in workers: is `${CLAUDE_SKILL_DIR}` in the `write-code` topic links substituted when the skill is preloaded into a worker via `skills:`, and can the worker open those files? Not documented ([preload skills into subagents](https://code.claude.com/docs/en/sub-agents#preload-skills-into-subagents)). Also: does a worker's `skills:` take `write-code` or `web-agentic-harness:write-code`? | design §7, §8 | 1 |
| 2 | SessionStart hook: do its identity line and its notes ("Harness not initialised" when `.project/` is missing, the output-style note, the failed-script note) reach Claude? Is the Conductor output style active when `outputStyle` is set? Does `/reload-plugins` fire SessionStart? | design §9, §11 | 1 |
| 3 | `/code-review` and `/security-review` on real PRs: what they catch, how they fit the Review gate, and that `/code-review` without `--fix` never edits | design §6 | 3 |
| 6 | Skills and MCP tools from other plugins in workers: does a worker see the skill descriptions (own, project, user, other plugins), and can it invoke those skills and the MCP tools of other plugins? The docs say a subagent inherits the parent's MCP tools and can still invoke unlisted project, user and plugin skills through the Skill tool; whether it sees their descriptions isn't documented ([sub-agents](https://code.claude.com/docs/en/sub-agents)) | design §7 | 1 |
| 7 | Does `"outputStyle": "web-agentic-harness:Conductor"` in the project's `.claude/settings.json` select the plugin's style? The docs show `<plugin>:<name>` only in the `/output-style` picker ([output styles](https://code.claude.com/docs/en/output-styles)). The docs say the value is case-sensitive; check it here too | design §10, §11 | 1 |
| 8 | Does `/reload-plugins` re-read output styles after the style file is edited? The docs say a restart is needed for edited style files | design §11 | 1 |
| 9 | Do `disallowedTools` entries like `mcp__plugin_sanity_Sanity` block the whole server for a plugin subagent (`tester`, `web-tester`, `reviewer`)? Is the matching case-sensitive? Do `mcp__Sanity` and `mcp__DatoCMS` do the same for servers a developer added? | design §7 | 1 |
| 10 | `cms-guard` under `bypassPermissions`: (a) does PreToolUse hook input carry `permission_mode`? The docs list it as a common field but say not every event receives it, and the PreToolUse example doesn't show it ([hooks](https://code.claude.com/docs/en/hooks)); log the input once with a temporary `PreToolUse` hook that writes stdin to a file. (b) In a throwaway repo with a `.project/` folder and a fake `sanity` executable on the PATH that only prints a line (so nothing can reach a CMS), with the session in `bypassPermissions` mode and the repo's `.claude/settings.json` enabling the plugin (as the boilerplate's does): ask Claude to run `sanity datasets delete production`. Expected: the hook denies, Claude gets the reason ("blocked because this session skips permission prompts", the developer runs it themselves), and the fake `sanity` is not run. In the same repo, `sanity datasets delete staging` must run. If (a) fails, the check never fires and the gap stays as documented (design §9): remove the `permission_mode` branch from `cms-guard.mjs`, its tests, and the `bypassPermissions` wording in design §9 and the hooks table, and restore the note that the docs don't say whether a hook `ask` prompts under `bypassPermissions`. (c) For the record: with the logging hook swapped for one that always answers `ask` on a harmless command (`echo hi`), does the prompt appear under `bypassPermissions`? Never run anything against a real CMS dataset | design §9 | 1 |
| 12 | Built-in browser in workers: does the `web-tester` subagent get the Claude Code app's built-in browser tools (`mcp__Claude_Browser__*`), and does the server-level allow rule `mcp__Claude_Browser` in the project settings let them run without a prompt (beyond the Claude Code app's per-site prompt)? Not documented | design §7, §10, §12 | 1 |

## Results

| # | Date | Claude Code | Result |
|---|---|---|---|
| 0 | 2026-11-14 | 2.1.325 | The workers-only edit hook can tell Conductor from a worker: PreToolUse input carries `agent_id` only for subagent calls |
| 4 | 2026-11-28 | n/a | Obsolete, not run: no worker runs on Haiku since the `chore` worker was removed |
| 5 | 2026-11-28 | n/a | Obsolete, not run: the workers-only edit hook is removed (Conductor's own edits are limited by its instructions, and the workers by their briefs), so there is no `agent_type` regex left to tighten. Result 0 stays as the record of what the hook input carries |
| 11 | 2026-11-29 | 2.1.330 | Install: a committed `.claude/settings.json` with `extraKnownMarketplaces.cortvi` and `enabledPlugins` loads the plugin in a new session after the trust dialog, with no install step, only in projects that enable it. The Claude Code app's plugin list doesn't show it. Settled in design §11 (Install) |
