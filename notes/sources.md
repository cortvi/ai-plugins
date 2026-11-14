# Sources

Research log: sources, skill sets evaluated and credits. What users need is in [docs/links.md](../docs/links.md).

MIT notices for adopted skills ship as the upstream `LICENSE` file inside each adopted skill's folder (`plugin/skills/<skill>/LICENSE`).

## Claude Code docs
All pages are under https://code.claude.com/docs/en/.

| Page | Used for |
|---|---|
| [permission-modes](https://code.claude.com/docs/en/permission-modes) | Permission modes |
| [sandboxing](https://code.claude.com/docs/en/sandboxing) | Sandbox platform support |
| [sub-agents](https://code.claude.com/docs/en/sub-agents) | Agent frontmatter |
| [model-config](https://code.claude.com/docs/en/model-config) | Model and effort |
| [settings](https://code.claude.com/docs/en/settings), [settings-reference](https://code.claude.com/docs/en/settings-reference) | Project settings, marketplaces, enabled plugins; settings in cloud sessions |
| [skills](https://code.claude.com/docs/en/skills) | Skill format |
| plugins: [components](https://code.claude.com/docs/en/plugins/components), [manifest-reference](https://code.claude.com/docs/en/plugins/manifest-reference), [marketplace-reference](https://code.claude.com/docs/en/plugins/marketplace-reference), [install](https://code.claude.com/docs/en/plugins/install), [org](https://code.claude.com/docs/en/plugins/org), [loading](https://code.claude.com/docs/en/plugins/loading), [host-marketplace](https://code.claude.com/docs/en/plugins/host-marketplace), [cli-reference](https://code.claude.com/docs/en/plugins/cli-reference) | What a plugin ships; install; team setup and cloud sessions; loading and plugin dependencies; versions and auto-update; `plugin update` and `plugin validate --strict` |
| [hooks](https://code.claude.com/docs/en/hooks) | Hook events, blocking, `stop_hook_active`; Stop 8-continuation cap and SessionEnd 1.5 s timeout |
| [commands](https://code.claude.com/docs/en/commands) | Built-ins: `/code-review`, `/security-review`, `/simplify`, `/init`, `/verify`, `/run`, `/run-skill-generator` |
| [slack](https://code.claude.com/docs/en/slack) | Slack integration; retirement notice |
| [routines](https://code.claude.com/docs/en/routines) | Routine triggers: schedule, API, GitHub (none for Linear) |
| [claude-code-on-the-web](https://code.claude.com/docs/en/claude-code-on-the-web), [cloud-environments](https://code.claude.com/docs/en/cloud-environments) | Cloud sessions; what carries over from your setup |
| [chrome](https://code.claude.com/docs/en/chrome) | Claude in Chrome not supported in WSL |
| [quickstart](https://code.claude.com/docs/en/quickstart) | Installing Claude Code (README prerequisites) |
| [github-actions](https://code.claude.com/docs/en/github-actions) | GitHub Actions |

## Other sources
- Claude Tag: [for Claude Code users](https://claude.com/docs/claude-tag/concepts/for-claude-code-users) (repo hooks don't run), [how it works](https://claude.com/docs/claude-tag/concepts/how-it-works) (branches and PRs on GitHub), [customize](https://claude.com/docs/claude-tag/admins/customize) (no server-managed settings in channel sessions): why it is not used. The harness denies `git push`, and Claude Tag pushes changes to GitHub as a branch or pull request.
- [Linear MCP](https://linear.app/integrations/claude): reading and writing Linear issues.
- Sanity [roles](https://www.sanity.io/docs/user-guides/roles) and [custom role with the Access API](https://www.sanity.io/docs/content-lake/build-a-custom-role-with-the-access-api): custom roles are Enterprise, the route to dataset-scoped tokens.
- [Sanity CLI](https://www.sanity.io/docs/cli-reference) and [DatoCMS CLI](https://www.datocms.com/docs/cli): the write commands the protected-write hook recognises (page-level links in [design §9](design.md#9-hooks)).
- [DatoCMS roles](https://www.datocms.com/docs/general-concepts/roles-and-permission-system): a role can be limited to sandbox environments.
- [eslint-plugin-import-x `order`](https://github.com/un-ts/eslint-plugin-import-x/blob/master/docs/rules/order.md): `warnOnUnassignedImports`.
- [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) (Node.js LTS is its stated requirement).
- [ralph-loop](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/ralph-loop): loop plugin where a Stop hook re-feeds the prompt; not adopted.
- [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) (Anthropic): background on harness design.
- [GitHub: triggering a workflow](https://docs.github.com/en/actions/using-workflows/triggering-a-workflow): status Action trigger.

## Credits
The harness reuses ideas from both projects and adapts some skills.
- [agent-skills](https://github.com/addyosmani/agent-skills) by Addy Osmani (MIT, © Addy Osmani)
- [pstack](https://github.com/cursor/plugins) by Lauren Tan (MIT, Lauren Tan)

### Ideas by origin
| Harness piece | Taken from | Idea |
|---|---|---|
| `/spec` | Addy `interview-me`, `spec-driven-development` | Interview style; spec before code |
| `/plan` | Addy `planning-and-task-breakdown` | Sized vertical-slice tasks |
| `/build` | Addy `incremental-implementation`; pstack `bug-fix`, `refactoring`, `orchestrate` | One task at a time; playbooks |
| `source-driven-development` | Addy skill of the same name | Detect versions, read official docs, cite, mark unverified (adapted) |
| `/launch-check` | Addy `shipping-and-launch` | Go-live checklist |
| `status.md`, specs | Addy `context-engineering` | Handoff; approval recorded in files |
| `decisions/` | Addy `documentation-and-adrs` | ADR template |
| Machine gate | Addy `constraint-driven-development`; pstack `principle-prove-it-works` | Weakening guard; real-page smoke check as a rule |
| Review gate | Addy `doubt-driven-development`; pstack `interrogate` | Reviewer gets the artifact, not the claim; proof or drop |
| Build loop, testing | Addy `test-driven-development`; pstack `tdd`, `principle-test-behavior-not-implementation` | Reproduce first; repo's own test commands; tests that fail when behaviour breaks and survive refactors |
| UI tasks | Addy `frontend-ui-engineering` | States and keyboard checklist |
| Smoke check | Addy `browser-testing` | Checklist |
| `/correct`, `/pr` | pstack `correct`, `opening-a-pr` | Enforce a repeated mistake at the highest level (adapted); PR briefing |
| PR briefing | pstack `blast-radius` | Indirect consumers: CMS schemas and the queries reading them |
| Session start | pstack `session-pickup` | Re-verify inherited claims |

### Rejected
- pstack router, principles, multi-model fan-out: not adopted. Never-block-on-the-human contradicts the Ready gate.
- Addy review, simplify and security skills: built-ins `/code-review`, `/simplify` and `/security-review` cover them.
