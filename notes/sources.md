# Sources

Research log: sources, skill sets evaluated and credits. What users need is in [docs/links.md](../docs/links.md).

MIT notices for adopted skills ship as the upstream `LICENSE` file inside each adopted skill's folder (`plugin/skills/<skill>/LICENSE`).

## Claude Code docs
All pages are under https://code.claude.com/docs/en/.

| Page | Used for |
|---|---|
| [permission-modes](https://code.claude.com/docs/en/permission-modes) | Permission modes |
| [sandboxing](https://code.claude.com/docs/en/sandboxing) | Sandbox platform support |
| [sub-agents](https://code.claude.com/docs/en/sub-agents) | Agent frontmatter; fork mode (`CLAUDE_CODE_FORK_SUBAGENT`) and waiting for a worker's result |
| [model-config](https://code.claude.com/docs/en/model-config) | Model and effort |
| [settings](https://code.claude.com/docs/en/settings), [settings-reference](https://code.claude.com/docs/en/settings-reference) | Project settings, marketplaces, enabled plugins; settings in cloud sessions |
| [skills](https://code.claude.com/docs/en/skills) | Skill format; how a skill gets its command name; `${CLAUDE_SKILL_DIR}` substitution |
| [context-window](https://code.claude.com/docs/en/context-window) | What survives compaction; SessionStart context cap |
| plugins: [components](https://code.claude.com/docs/en/plugins/components), [manifest-reference](https://code.claude.com/docs/en/plugins/manifest-reference), [marketplace-reference](https://code.claude.com/docs/en/plugins/marketplace-reference), [install](https://code.claude.com/docs/en/plugins/install), [org](https://code.claude.com/docs/en/plugins/org), [loading](https://code.claude.com/docs/en/plugins/loading), [host-marketplace](https://code.claude.com/docs/en/plugins/host-marketplace), [cli-reference](https://code.claude.com/docs/en/plugins/cli-reference) | What a plugin ships; install; team setup and cloud sessions; loading and plugin dependencies; versions and auto-update; `plugin update` and `plugin validate --strict` |
| [output-styles](https://code.claude.com/docs/en/output-styles) | Plugins ship output styles in `output-styles/`; the `outputStyle` setting (case-sensitive); `keep-coding-instructions`; `force-for-plugin` (not used); styles don't apply to subagents; style edits need a restart |
| [hooks](https://code.claude.com/docs/en/hooks) | Hook events and blocking; `permissionDecision` `ask` (a permission prompt that shows the reason; nothing is said about `bypassPermissions`); `onFailure` and exit code 2 (a crashed hook lets the tool call run unless it blocks); `agent_id` and `agent_type`; SessionEnd 1.5 s timeout; SessionStart cap (past it only a ~2,000-character preview is shown), exit code 2 (a notice only: the session proceeds) and sources; `cwd` and `CLAUDE_PROJECT_DIR` |
| [commands](https://code.claude.com/docs/en/commands) | Built-ins: `/plan` (plan mode), `/simplify`, `/code-review`, `/security-review` |
| [slack](https://code.claude.com/docs/en/slack) | Slack integration; retirement notice |
| [routines](https://code.claude.com/docs/en/routines) | Routine triggers: schedule, API, GitHub (none for Linear) |
| [claude-code-on-the-web](https://code.claude.com/docs/en/claude-code-on-the-web), [cloud-environments](https://code.claude.com/docs/en/cloud-environments) | Cloud sessions; what carries over from your setup |
| [chrome](https://code.claude.com/docs/en/chrome) | Claude in Chrome not supported in WSL |
| [quickstart](https://code.claude.com/docs/en/quickstart) | Installing Claude Code (README prerequisites) |
| [github-actions](https://code.claude.com/docs/en/github-actions) | GitHub Actions |

## Other sources
- Claude Tag: [for Claude Code users](https://claude.com/docs/claude-tag/concepts/for-claude-code-users) (repo hooks don't run), [how it works](https://claude.com/docs/claude-tag/concepts/how-it-works) (branches and PRs on GitHub), [customize](https://claude.com/docs/claude-tag/admins/customize) (no server-managed settings in channel sessions): why it is not used. The harness asks before `git push` and `gh pr create` and has Conductor push only when the developer asks, while Claude Tag pushes changes to GitHub as a branch or pull request on its own.
- [Linear MCP](https://linear.app/integrations/claude): reading and writing Linear issues.
- Sanity [roles](https://www.sanity.io/docs/user-guides/roles) and [custom role with the Access API](https://www.sanity.io/docs/content-lake/build-a-custom-role-with-the-access-api): custom roles are Enterprise, the route to dataset-scoped tokens.
- [Sanity CLI](https://www.sanity.io/docs/cli-reference) and [DatoCMS CLI](https://www.datocms.com/docs/cli): the write commands the protected-write hook recognises (page-level links in [design §9](design.md#9-hooks)).
- [DatoCMS roles](https://www.datocms.com/docs/general-concepts/roles-and-permission-system): a role can be limited to sandbox environments.
- [eslint-plugin-import-x `order`](https://github.com/un-ts/eslint-plugin-import-x/blob/master/docs/rules/order.md): `warnOnUnassignedImports`.
- [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) (Node.js LTS is its stated requirement): [client configurations](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/client-configurations.md) (the `claude mcp add` command) and [tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md) (tool names).
- [Nuxt route announcer](https://nuxt.com/docs/4.x/api/components/nuxt-route-announcer): announces the page title on route change.
- [ralph-loop](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/ralph-loop): loop plugin where a Stop hook re-feeds the prompt; not adopted.
- [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) (Anthropic): background on harness design.

## Credits
The harness reuses ideas from both projects and adapts some skills.
- [agent-skills](https://github.com/addyosmani/agent-skills) by Addy Osmani (MIT, Copyright (c) 2025 Addy Osmani)
- [pstack](https://github.com/cursor/plugins) by Lauren Tan (MIT, Copyright (c) 2026 Lauren Tan)

### Ideas by origin
| Harness piece | Taken from | Idea |
|---|---|---|
| Agreeing the change | Addy `interview-me` | Interview style; agree the change before code |
| Change flow | Addy `incremental-implementation`; pstack `bug-fix`, `refactoring`, `orchestrate` | One change at a time; playbooks |
| `source-driven-development` | Addy skill of the same name | Detect versions, read official docs, cite, mark unverified (adapted) |
| `/launch-check` | Addy `shipping-and-launch` | Go-live checklist |
| `status.md`, `.project/` | Addy `context-engineering` | Project state kept in files, not in the chat |
| `decisions/` | Addy `documentation-and-adrs` | ADR template |
| Machine gate | Addy `constraint-driven-development`; pstack `principle-prove-it-works` | Weakening guard; real command output as a rule |
| Review gate | Addy `doubt-driven-development`; pstack `interrogate` | Reviewer gets the artifact, not the claim; proof or drop |
| Testing | Addy `test-driven-development`; pstack `tdd`, `principle-test-behavior-not-implementation` | Reproduce first; repo's own test commands; tests that fail when behaviour breaks and survive refactors |
| UI tasks | Addy `frontend-ui-engineering` | States and keyboard checklist |
| Browser check (`web-tester`) | Addy `browser-testing` | Checklist |
| `/correct`, `/pr` | pstack `correct`, `opening-a-pr` | Enforce a repeated mistake at the highest level (adapted); PR briefing |
| `reviewer` checklist | Addy `code-simplification`, `code-review-and-quality`; pstack `comment-sicko` | Report-only conformance review of the diff: guardrails against over-flagging, comment hygiene, findings with severity and proof. Ideas only, written in our own words |
| PR briefing | pstack `blast-radius` | Indirect consumers: CMS schemas and the queries reading them |
| Session start | pstack `session-pickup` | Re-verify inherited claims |

### Rejected
- pstack router, principles, multi-model fan-out: not adopted. Never-block-on-the-human contradicts the human gates.
- Addy security skill: the built-in `/security-review` covers it.
