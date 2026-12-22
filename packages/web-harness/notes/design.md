# Design

The build spec for the plugin. As each part is implemented in its plugin file (`output-styles/conductor.md`, a skill, an agent, a hook, `skills/init-harness/files/`, `skills/kickoff/files/`), it moves there and is deleted from this file. What stays here is what is not built yet, and the reasoning behind what is.

The why is in [philosophy.md](../docs/philosophy.md), and what Conductor always follows, with the terms it uses, is in [conductor.md](../plugin/output-styles/conductor.md). Claude Code facts are checked against the [Claude Code docs](https://code.claude.com/docs/en/) and linked inline. The pages a user needs are in [links.md](../docs/links.md). Anything unverified is under [Open items](#15-open-items).

## Where each part goes

| Design section | Target in `plugin/` |
|---|---|
| 1 Overview | README (daily workflow); the rest is covered by the rows below |
| 2 Roles & authority | `output-styles/conductor.md` (role, authority, identity); worker models and effort in `agents/`; `config.json` in `skills/init-harness/files/` |
| 3 Project knowledge | The ADR, question and assumption formats: `output-styles/conductor.md` (Project records). `brief.md` and `harness-fit.md` to `skills/kickoff`. `CLAUDE.md`, `config.json`, `launch.json` to `skills/init-harness/files/`; the `status` and `coverage` scripts (each a folder of modules, plus the `shared` one) to `scripts/` in the plugin; the CI GitHub Action to `skills/kickoff/files/`; `launch.md` to `skills/launch-check`. The scripts run from the plugin, in the SessionStart hook and before every Conductor commit. The emoji they use: `emoji.md` |
| 4 Change flow | `output-styles/conductor.md` (Change flow); start to the SessionStart hook; End to `skills/pr` |
| 5 Decisions & confidence | `output-styles/conductor.md` (Confidence, Project records) |
| 6 Gates | Machine and Human gates: `output-styles/conductor.md`; Review gate to `skills/pr` |
| 7 Workers & briefs | `agents/`: one file per worker, carrying its role, its brief differences and, for the reviewer, its checklist; `skills/worker-rules` for the rules all four share |
| 8 Skills | One `skills/<name>/` folder per row; credits stay in `notes/sources.md` |
| 9 Hooks | `hooks/` and `scripts/` |
| 10 Settings & permissions | `skills/init-harness/files/` (`.claude/settings.json`) |
| 11 Distribution | README and `skills/init-harness/files/`; the plugin manifest in `plugin/`; Conductor as an output style: `output-styles/` |
| 12 Integrations | README (MCP servers through the Claude Code app, GitHub repo settings); the CI GitHub Action in `skills/kickoff/files/` |
| 13 Testing | `write-code` (Tests) and `output-styles/conductor.md` (visual pass) |
| 14 Not included yet, 15 Open items | Stay here until resolved |
| Conductor standards (judgment, dependencies, code and minimums, pushback, communication) | `output-styles/conductor.md` |
| `/init-harness` project files (§8) | `skills/init-harness` and its `files/` folder |
| `/kickoff`: the brief, the harness fit, lint config, CI workflow (§8) | `skills/kickoff` and its `files/` folder |
| `/pr`: the flow, the review and its findings, the briefing and the PR opening (§4, §6, §8) | `skills/pr`: `SKILL.md`, `review.md`, `briefing.md` |
| `/test-effect`: the modes, the production gate, the markers and record (§8) | `skills/test-effect`: `SKILL.md`, and the runtime, a workspace package, in `files/test-effect/` |

## 1. Overview

Built: the daily workflow is in the [README](../README.md#daily-workflow), the rules of each step in [conductor.md](../plugin/output-styles/conductor.md) (Change flow), and what lives in the plugin and what in a project in the README's Map and the package [CLAUDE.md](../CLAUDE.md).

The split between the plugin and the project files exists because of plugin limits (§11). The project files are fixed, not generated. The plugin isn't split by stack (core, Nuxt, CMS): every project gets the full copy, and `/kickoff` fits it to the project's stack.

**In short:** one plugin plus a small fixed set of files written into each project, fitted to the project's stack by `/kickoff`.

## 2. Roles & authority

Built: roles, authority order, gates and identity in [conductor.md](../plugin/output-styles/conductor.md) (Authority, Identity, Human gates, Confidence); the workers' model and effort in [agents/](../plugin/agents/); who the tech lead and lead developers are, in [config.json](../plugin/skills/init-harness/files/.project/config.json) and [init-harness](../plugin/skills/init-harness/SKILL.md).

- The developer owns the understanding of the project; Conductor owns the understanding of the repo (code).
- The harness sets no model or effort for Conductor: a plugin can't ship them, so each developer picks them (§11).
- Client vs tech disagreements are settled in person by the lead developer with the client side, and reported by developers.

**In short:** humans decide and approve, the lead developer holds the project's authority, Conductor talks and delegates, workers execute.

## 3. Project knowledge

Built:

- Record formats (ADR, question, assumption): [conductor.md](../plugin/output-styles/conductor.md) (Project records). `config.json`: [its template](../plugin/skills/init-harness/files/.project/config.json), with its keys in conductor.md (Authority).
- `brief.md`: [write-brief.md](../plugin/skills/kickoff/write-brief.md). `harness-fit.md`: [stack-fit.md](../plugin/skills/kickoff/stack-fit.md), applied by [apply.md](../plugin/skills/kickoff/apply.md). Their approval: [approval.md](../plugin/skills/kickoff/approval.md).
- The project `CLAUDE.md`: [its template](../plugin/skills/init-harness/files/CLAUDE.md).
- `status.md` and `coverage.md`: the scripts in [status/](../plugin/scripts/status/) and [coverage/](../plugin/scripts/coverage/) (shared code in [shared/](../plugin/scripts/shared/)) and their tests in [tests/status](../tests/status) and [tests/coverage](../tests/coverage). The emoji they use: [emoji.md](../plugin/emoji.md).
- The `status` script of `package.json` and the expected scripts: [init-harness](../plugin/skills/init-harness/SKILL.md) and [apply.md](../plugin/skills/kickoff/apply.md) (Scripts).

One Markdown file per entry, with flat frontmatter, so merges don't conflict and the scripts can read it with a simple parser. Ids are the creation date plus a slug, never a counter: two branches would otherwise create the same number. A replaced record is deleted in the commit that adds the new one; git keeps the old one.

Conductor's record rules say how a record reads, not only which sections it has, and show a short ADR: with the sections alone, real projects got dense paragraphs that repeated the code and retold the chat, and nobody could find the decision in them. An example steers the writing better than more rules.

Developers may also edit `.project/` by hand: it is shared with Conductor, and such edits aren't flagged. There is no README list of "decisions not to revert": an ADR is the record.

The project `CLAUDE.md` also holds the rule-to-enforcement table, which `/correct` (not built yet) fills; until then rows are added by hand.

`launch.md` is the go-live checklist `/launch-check` (not built yet) will write in `.project/`, committed (§8). Each re-run updates it; every item is marked done, pending or the developer's to do.

`status.md` is committed in the PR itself, so it can be checked any time, also on GitHub. It is not injected into context: Conductor reads it at session start, and the developer reads it too.

`status.md` and `coverage.md` are regenerated at session start by the SessionStart hook, which injects nothing from them. Never from SessionEnd: its default timeout is 1.5 s and a plugin's hook timeouts don't raise it ([hooks](https://code.claude.com/docs/en/hooks#sessionend)). The coverage parser is static: tests registered through helper functions are listed where they're defined.

There is no post-merge GitHub Action: the files travel in the PR, so they are already on the default branch when the PR merges.

The scripts live in the plugin, not in `.project/`: nothing is copied into the project, so replacing the copy updates them.

**In short:** intent, decisions and state live in `.project/`; everything derivable is generated or answered on demand.

## 4. Change flow

Built: [conductor.md](../plugin/output-styles/conductor.md#change-flow) (Always, Change flow), the [SessionStart hook](../plugin/scripts/session-start/index.mjs) for the start, [skills/pr](../plugin/skills/pr/SKILL.md) for the end and the PR opening. What stays is the reasoning.

- Nothing is committed until the developer says so, so they review the work as one whole first. Commits happen only in the change flow, `/pr`, `/init-harness` and `/kickoff`: the `write-code` skill carries no commit rules.
- Git reads trailers only from the message's last paragraph (`%(trailers)`, which the status script uses), so every trailer, `Co-Authored-By:` included, goes in that one block with no blank line between them: a `Setup:` cut off by a blank line left four harness commits flagged on 2026-12-16.
- PRs merge with a merge commit ([§12](#12-integrations)), so the branch's commits land on the default branch as they are, trailers included.
- A red test can't pass the Machine gate, so a bug's reproducing test and its fix are committed together, once the gate is green.
- Atomization: the file layout is code architecture and Conductor's call ([§2](#2-roles--authority)), so the split a change needs is in the `implementer`'s brief. A file that was already long is split as its own change, so the PR's diff stays about what it delivers. The `reviewer` checks it ([§7](#7-workers--briefs)); no lint rule does, because line counts don't measure concerns.
- A PR carries the changes agreed for it, and a change that grows past one reviewable PR is split before it is built, not after.
- `gh pr create --draft`, `gh pr ready` and `git push` are `ask` rules ([§10](#10-settings--permissions)): the approval prompt is the developer's explicit request.

## 5. Decisions & confidence

Built: [conductor.md](../plugin/output-styles/conductor.md#confidence) (Confidence, with the 🟢 🟡 🔴 levels; Pushback; Project records, with the ADR format and its replacement). What stays is the reasoning.

- Reversibility does not change the gate: the `reversible` field only informs the lead developer.
- An accepted ADR's replacement deletes the old file because git keeps the old record (`git log --diff-filter=D -- <path>`).

## 6. Gates

Built: Machine and Human gates in [conductor.md](../plugin/output-styles/conductor.md#change-flow) (Change flow, [Human gates](../plugin/output-styles/conductor.md#human-gates)); the Review gate in [skills/pr](../plugin/skills/pr/review.md) (`review.md`). What stays is the reasoning.

**Review gate.** `/security-review` diffs against `origin/HEAD`, origin's default branch, and takes no base ([errors](https://code.claude.com/docs/en/errors#security-review-fails-without-origin-head)). Pointing `origin/HEAD` at the base with `git remote set-head origin <branch>` and restoring it afterwards needs no network, unlike `--auto`. While it points at the base, the shell guard reads that branch as the default one: `main` and `dev` stay protected, and nothing is pushed during the review. Open test 20 in [tests.md](tests.md) checks that the review then covers only the branch's own diff.

**Code changed outside the harness (human gate 17).** It needs no separate approval: Conductor analyses a developer's own commit as if it had been made inside the harness, and the commit that closes the review carries `Reviewed: <sha>`.

## 7. Workers & briefs

Built: [`agents/`](../plugin/agents/), one file per worker with its model, `disallowedTools`, brief format and return, and for the `reviewer` its checklist. What stays is the reasoning.

Keep the set small. Read-only exploration uses Claude Code's built-in `Explore` agent, not a worker of ours ([sub-agents](https://code.claude.com/docs/en/sub-agents)).

Workers set `effort: high` in their agent frontmatter; without it, a worker takes the session's effort level only when it runs on the session's model ([sub-agents](https://code.claude.com/docs/en/sub-agents)). The output style doesn't reach workers ([§11](#11-distribution)), so the rules they share (the brief, the limits, `Blocked:`) are the `worker-rules` skill, which every worker preloads through `skills:` (the full content is injected at startup, [sub-agents](https://code.claude.com/docs/en/sub-agents)): a rule lives once, not pasted into four agents that drift. The `web-tester` preloads only that one, because it writes and reviews no code; the others also preload `write-code`. A skill set to `disable-model-invocation` can't be preloaded, so `worker-rules` sets `user-invocable: false` instead. Each agent file keeps its role, its brief differences and its return format.

Workers set no `tools:` allowlist: they inherit the session's tools and restrict them with `disallowedTools` only. An allowlist needs upkeep for every new tool or MCP server and silently breaks workers, for instance by hiding the Claude Code app's built-in browser tools. Every worker disallows `Agent`, because subagents can spawn subagents ([sub-agents](https://code.claude.com/docs/en/sub-agents)). The `tester`, `web-tester` and `reviewer` also disallow the CMS MCP servers: a subagent inherits the parent's MCP tools, and the protected-write hook only sees shell commands ([§9](#9-hooks)), so the MCP route needs its own block. The entries name a server, not a tool. A server-level entry (`mcp__<server>` or `mcp__<server>__*`) withholds every tool of that server from a subagent ([sub-agents](https://code.claude.com/docs/en/sub-agents#restrict-which-tools-a-subagent-can-use)); an entry in the server's exact case withholds them all (test 9 in [tests.md](tests.md)); whether the match is case-sensitive isn't documented and stays open there. A CMS server registered under another name isn't covered.

A worker can't converse, so whatever it would ask Conductor (an ambiguous brief, an area outside its scope, a write the brief doesn't cover, a missing copy or decision, a hook block) comes back as `Blocked:` ([worker-rules](../plugin/skills/worker-rules/SKILL.md)).

The files in a brief are a scope, not a fence: a worker may also change other files the goal clearly needs and lists each with its reason. Conductor owns the code and answers for every changed file; the claims a worker makes are checked against the diff, and the concerns and opinions it raises are weighed.

## 8. Skills

Built: [skills/init-harness](../plugin/skills/init-harness/SKILL.md), [skills/kickoff](../plugin/skills/kickoff/SKILL.md) (with its [ESLint](../plugin/skills/kickoff/files/eslint/README.md) and [Stylelint](../plugin/skills/kickoff/files/stylelint/README.md) files), [skills/pr](../plugin/skills/pr/SKILL.md), [skills/test-effect](../plugin/skills/test-effect/SKILL.md), [skills/write-code](../plugin/skills/write-code/SKILL.md) and [skills/worker-rules](../plugin/skills/worker-rules/SKILL.md). Not built: `/correct`, `/launch-check` and `source-driven-development`.

Plugin `web-harness`. Plugin skills are invoked as `/web-harness:<skill>`; a bare name works only when no other command uses it ([skills](https://code.claude.com/docs/en/skills#how-a-skill-gets-its-command-name)). Every `SKILL.md` sets `name:`, the bare command name is documented only with it. There is no planning skill: developers plan big work with Claude Code's built-in plan mode ([commands](https://code.claude.com/docs/en/commands)). This file and the README use the short names.

| Skill | Purpose | Source |
|---|---|---|
| `source-driven-development` | Detect versions, read official docs, cite, mark unverified. It holds the official doc URLs the agents fetch, so they don't go in `docs/links.md`: Nuxt https://nuxt.com/docs, Vue https://vuejs.org/guide, Sanity https://www.sanity.io/docs, DatoCMS https://www.datocms.com/docs, GSAP https://gsap.com/docs (all checked to load) | Addy (MIT), adapted to Nuxt, Sanity, Dato |
| `/correct` | Repeated mistake enforced at the highest level (architecture, types, lint and tests, docs last); rule-to-enforcement table in project `CLAUDE.md`. The developer runs it any time; Conductor suggests it when the developer corrects the same kind of mistake a second time, or a review finding repeats across PRs | pstack `correct` (MIT), adapted |
| `/launch-check` | Go-live checklist: redirects, SEO defaults, prod env and dataset, error pages, project perf targets, developer visual pass at the `resolutions` in `.project/config.json`, domains, integrations and external services still to configure, the CMP, and the checks listed below. Everything is collected into a committed `.project/launch.md` checklist that re-runs update, each item marked done, pending, or the developer's to do | Adapted from Addy (MIT) |

- `/init-harness`, `/kickoff`, `/pr` and `/test-effect` set `disable-model-invocation: true`, so Claude and the workers can't start them through the Skill tool; only the developer runs them. Conductor's instructions say so ([conductor.md](../plugin/output-styles/conductor.md#where-rules-live)), because these skills' descriptions aren't in its context.
- `write-code` is own work and the tech lead approves it. Its topic files are read on demand through `${CLAUDE_SKILL_DIR}` links ([substitutions](https://code.claude.com/docs/en/skills#available-string-substitutions)), which a preloaded worker gets as absolute paths and can open (test 1 in [tests.md](tests.md)).
- No CMS skills: the CMS (Sanity or Dato) does not change during a project, so `/kickoff` settles it at project start.
- Built-ins used instead of custom skills: `/simplify` (it applies its fixes; with the `reviewer`, it covers what a change leaves behind in its diff), `/code-review` (report-only, never with `--fix`) and `/security-review`. The docs say Claude can start [`/code-review`](https://code.claude.com/docs/en/code-review-local#let-claude-start-the-review) and [`/security-review`](https://code.claude.com/docs/en/skills#restrict-claudes-skill-access), and list [`/simplify`](https://code.claude.com/docs/en/commands#all-commands) as a bundled skill; they don't say whether a running skill may start them, so `/pr` asks the developer to run one the Skill tool refuses. Repo-wide leftovers (orphan pages, unused locale keys) are not a harness job.
- pstack `principle-prove-it-works` is adopted as a rule, not a skill: reports carry real command output, never a claim.
- Credits and MIT notices of adopted skills: [sources.md](sources.md).

`/kickoff`: the Deployments links sit in the README, not in `config.json`: they are information, not configuration, so they go where people look for them. The app-code change a stack choice needs is in the `## Consequences` of the ADR that records the choice, not in the harness fit: the fit is a standing recipe that each update re-applies, where a one-off change would go stale once done.

**Questions** to the developer, in `/kickoff` and everywhere else, follow the format in Conductor's Communication section ([conductor.md](../plugin/output-styles/conductor.md#communication)).

**Lint config** (set up by `/kickoff`; files and merge steps in [files/eslint](../plugin/skills/kickoff/files/eslint/README.md)). The project's ESLint config is the project's existing config plus the agreed rules it lacks (`@nuxt/eslint` and `@stylistic`). The existing config already owns indentation, quotes, semicolons, trailing commas, line length, arrow parens, operator breaks, type-member delimiters and Vue template formatting, so the `write-code` skill doesn't restate any of this. A hit that is necessary is reported, not disabled, because a new disable is a weakening (§6). Reasons and what was dropped:

- Braces: an earlier local rule that also made a block with a one-line body keep its brace on the statement line was dropped: too complex for what it bought.
- No `vue/no-restricted-block` for `style`: a component may have one `<style>` block that binds CSS variables with `v-bind()` (write-code, SCSS), so the block can't be banned.
- `import-x/order`: the warnings about side-effect imports are not auto-fixable ([order docs](https://github.com/un-ts/eslint-plugin-import-x/blob/master/docs/rules/order.md)).
- `@stylistic/list-style` ([docs](https://eslint.style/rules/list-style)) replaces `@stylistic/object-curly-newline` and `@stylistic/object-property-newline`, both deprecated in `@stylistic` 6.0.0.
- `vue/html-self-closing`: the rule's default for `html.void` is `"never"`, so the option is required; the rule is partly auto-fixable ([docs](https://eslint.vuejs.org/rules/html-self-closing)).
- Not lintable, so they stay in the skill: SCSS braces (no linter checks them: Stylelint has no stylistic rules beyond the quotes and the line length), the `is-` prefix, JSDoc content.

**Stylelint** (set up by `/kickoff`; files and merge steps in [files/stylelint](../plugin/skills/kickoff/files/stylelint/README.md)). `no-descending-specificity` was tried and dropped, because nested state rules trigger it on legitimate code.

`/launch-check` **checks** (collected in `.project/launch.md`, and reported to the developer):

1. Every TODO and FIXME left in the code, all of them.
2. Tracking loads only after consent and is off on non-production deploys (previews). The tag or measurement ID belongs to the client. Third-party embeds that load before consent (maps, video, booking iframes) are reported to the developer as a human-gate item (tracking and third-party scripts), never blocked on.
3. Every URL referenced in the document head and structured data resolves (HTTP 200). The social share image is 1200×630.
4. A made-up URL and a bad dynamic param return HTTP 404 with `noindex`, and the URL stays as typed.
5. The sitemap covers every public dynamic route family (CMS slugs included), with hreflang alternates on multilingual sites. `robots.txt` and the sitemap point at the production domain.
6. `.env.example` lists every env var the code reads.
7. Every public form has abuse protection (a rate limit or a honeypot) and recorded consent.
8. Domains: the production domain, DNS, SSL, and the www/apex redirect.
9. Integrations and external services still to configure: production keys, webhooks (the CMS's included), email delivery, and analytics and other accounts handed to the client.
10. The CMP: the consent banner is configured and its categories match what loads.

Each item in `.project/launch.md` is marked done, pending, or the developer's to do. A re-run updates the file instead of writing a new one.

**`/test-effect`** (the flow is in [skills/test-effect](../plugin/skills/test-effect/SKILL.md)). Why it is built this way:

- One runtime, a workspace package (`@web-harness/test-effect`) that apps depend on, with panels namespaced by project and effect id: several effects, or several apps on one page, must not break each other. A registry on `globalThis` lets two copies of the runtime share the stacking and the hide-all hotkey.
- A workspace package and not a copy: the project's linter reformats a copied folder, so it drifts from the plugin, and every app would carry its own copy to update. The harness copy already commits the runtime to the repo, so a package needs no second copy, and an update to the plugin reaches every app. The runtime stays harness code, never marked or edited in the project: only what the project adds is temporary. Tweakpane is the package's own dependency so the package manager installs it next to the package: pnpm doesn't hoist an app's dependencies to the root, so a plain import from `.claude/` would not resolve.
- Presets live in the browser and travel as exported JSON files: the developer tunes without committing anything, and a designer on another machine gets a preset by file. A presets file in the repo would be one more thing to clean and review. Claude can't read the browser's storage, so Apply takes an exported file or the copied code.
- Markers (`test-effect: <id>`) plus a question record track the temporary code: `git grep` finds every line to remove, and the record keeps the unfinished decision on the status list, so a panel is not forgotten in the code.
- The gate is a file in each app (`test-effect-enabled.ts`), because production is a property of the host: two apps in one repo can deploy to different hosts. It is the host's deploy context, not dev mode: staging and preview builds are production-mode builds, and the designer reviews on them. Hosts like Vercel and Netlify already set a variable for it, so the gate adds no env var and no deploy setup. Production is the only place the panel must never be; reading the signal at build time lets the bundler drop the panel and Tweakpane from it.
- A library's panel lives in its playground: a library never ships panel code, so it exposes only a temporary setter.
- Tweakpane, a dependency of the runtime package, is chosen by the developer over a panel written by hand.

**In short:** a few own skills for the workflow, adapted open-source skills where they fit, built-ins everywhere else.

## 9. Hooks

Built: [hooks.json](../plugin/hooks/hooks.json) and [scripts/](../plugin/scripts/) (`session-start/`, `shell-guard/`, `cms-guard/`, `kickoff-gate/`, with `shared/` and `shared/shell/`), their rules in the code and its tests ([tests/](../tests/)); Conductor's side in [conductor.md](../plugin/output-styles/conductor.md) (Always, human gate 12); `node` on the PATH in the [README](../README.md#install).

The hooks are zero-dependency Node `.mjs` scripts: the team uses Windows, WSL and Mac with no central management, and Node is already required. Each sets an explicit `timeout` in seconds: the default for a command hook is 600.

- `${CLAUDE_PLUGIN_ROOT}` changes per plugin version. `${CLAUDE_PLUGIN_DATA}` survives updates, but it is one folder per plugin per user, shared by all projects, so per-project state doesn't go there ([path variables](https://code.claude.com/docs/en/plugins/components#path-variables-and-persistent-data)).
- The hooks have no dependencies. If one is ever needed: Claude Code installs a plugin's Node.js dependencies only from a `package.json` with a `bun.lock` or an npm lockfile (`package-lock.json` or `npm-shrinkwrap.json`), and skips `pnpm-lock.yaml`; it runs the lockfile's package manager from the user's PATH ([dependencies](https://code.claude.com/docs/en/plugins/loading#node-js-package-dependencies)).
- Output style check: the hook doesn't read managed settings or the command line, so a style set there still gets the note. The note is the only fallback: the style can't be injected (§11).
- Hooks fail closed. Without `"onFailure": "block"` (Claude Code v2.1.295 or later) a PreToolUse hook that crashes lets the tool call run ([hooks](https://code.claude.com/docs/en/hooks)). So `node` must be on the PATH of the environment Claude Code starts from, or every Bash and PowerShell call is blocked; WSL with nvm has it only in interactive shells.
- Hooks find the project root with `git rev-parse --show-toplevel`, run in the `cwd` of the hook input. `CLAUDE_PROJECT_DIR` points at the original folder, not at a worktree, so it isn't used.
- The shell guard and the CMS guard match both `Bash` and `PowerShell`, because Windows has a PowerShell tool.

**Protected writes**: the hook turns a CMS write into a permission prompt, and the `implementer`-only rule and the workers' `disallowedTools` (§7) back it. The CMS MCP servers have no hook, so for an MCP write the lead developer's authorization in chat, before the brief, is the only check.

No token-scoping layer is required: scoping a Sanity token to one dataset needs a custom role, an Enterprise feature ([roles](https://www.sanity.io/docs/user-guides/roles), [custom role with the Access API](https://www.sanity.io/docs/content-lake/build-a-custom-role-with-the-access-api)). A lead developer may still choose one Sanity project per environment, or a Dato role limited to sandbox environments ([DatoCMS roles](https://www.datocms.com/docs/general-concepts/roles-and-permission-system)), on a project where it is worth it. Not breaking production is part of the developer's job; Conductor helps.

Sources for the write commands the CMS guard recognises: Sanity [datasets](https://www.sanity.io/docs/cli-reference/dataset), [documents](https://www.sanity.io/docs/cli-reference/documents), [migrations](https://www.sanity.io/docs/cli-reference/cli-migration), [exec](https://www.sanity.io/docs/cli-reference/exec), [api](https://www.sanity.io/docs/cli-reference/cli-api); DatoCMS [environment, migration and maintenance commands](https://www.datocms.com/docs/cli/environment-migration-and-maintenance-commands), [cma commands](https://www.datocms.com/docs/cli/cli-commands-for-ai-coding-agents).

Known gaps, stated honestly: `pnpm run <script>` wrappers, Node scripts using JS clients, and MCP tools (the CMS MCP servers are blocked for the `tester`, `web-tester` and `reviewer` only, and the built-in browser's `javascript_tool` runs JavaScript in a page) are not caught by the CMS guard. Nothing technical checks who approves the prompt: it trusts the developer at the terminal ([philosophy §10](../docs/philosophy.md#10-trust)). The docs don't say whether a hook `ask` prompts under `bypassPermissions` (the harness never sets it), so when the hook input's `permission_mode` is `bypassPermissions` the hook denies instead of asking, and the developer runs the command themselves once the lead developer has authorized it. Whether PreToolUse input carries `permission_mode` at all is untested: test 10 in [tests.md](tests.md); without the field the gap stays. In `dontAsk` and `-p` runs nobody can answer the prompt, so `ask` fails closed. The developer, not a token, is the last protection for production.

Known limits of the shell guard:

- A bare push is checked against the current branch only. `push.default=upstream` or `matching`, `remote.<name>.push` and `branch.<name>.merge` aren't resolved.
- `GIT_DIR=` env prefixes and a `cd` in an earlier command aren't tracked.
- Git aliases, scripts, `git send-pack`, and `gh` or API calls that move refs aren't seen.
- Only `origin` defines the default branch.
- No case normalisation.
- It over-denies `--tags` while on a protected branch.
- For `.env` files: recursive reads (`grep -r`), scripts that read the file, brace expansion (`cat {.env,x}`) and commands built from variables aren't caught. A runner's flags hide an allowed command, so `pnpm --filter x exec dotenv` and `sudo cp .env x` are denied.
- Not read: `Start-Process -ArgumentList`, `-EncodedCommand`, a script piped to a shell (`… | iex`, `… | bash`) and commands built at run time. `eval` and `iex` are read only when their argument is a literal string.

Kickoff gate: it uses the code the `status` script also uses to read approvals and the tech lead (`shared/approval.mjs`, `shared/config.mjs`), so the two can't disagree on what an approval or a tech lead is. It covers the file-editing tools only: shell writes (`echo > file`, `sed -i`, `Set-Content`) aren't parsed, and Conductor's rule of no change work before the approvals (§4) still covers them, as it covers Conductor's own edits (trivial mechanical edits only) and the workers' briefs. The root `package.json` stays open for `/kickoff`, even though it is project code.

**In short:** the hooks block or prompt on the common cases, fail closed and run anywhere Node does; what they miss is listed, and every rule holds whether or not a hook fires.

## 10. Settings & permissions

Built: [settings.json](../plugin/skills/init-harness/files/.claude/settings.json) (written into the project by `/init-harness`, [SKILL.md](../plugin/skills/init-harness/SKILL.md)); the plugin limits that make it a project file: §11.

- `outputStyle` is `web-harness:Conductor`. The namespaced value works: test 7 in [tests.md](tests.md). The value is case-sensitive: one that matches no style gives the Default style ([output styles](https://code.claude.com/docs/en/output-styles)).
- `git push`, `gh pr create` and `gh pr ready` are `ask` rules: the approval prompt is the developer's explicit request for Conductor to push the branch, open the draft PR and mark it ready (§4). The shell guard still denies force pushes, deletions and pushes to `main`, `dev` or the default branch (§9). Agents never merge.
- The env files are denied as `Read(.env*)` followed by `Read(!.env.example)` in the same deny list. A deny pattern that starts with `!` is a gitignore negation: it carves the paths it matches out of the rules listed before it, so `.env.example` stays readable ([permissions](https://code.claude.com/docs/en/permissions)). Deny rules are easy to get around, so the shell guard enforces the same through Bash and PowerShell (§9).
- The sandbox is optional: it isn't supported on native Windows (WSL2, macOS and Linux only).
- Every allow and ask rule for a shell command is written twice, as `Bash(...)` and `PowerShell(...)`: a `Bash` rule doesn't apply to the PowerShell tool, which has its own permission rules. On WSL, Linux and macOS the PowerShell tool is opt-in.
- The harness sets no `model` or `effortLevel`: each developer picks them.
- The harness sets no permission mode. `auto` and `bypassPermissions` set in a project's `.claude/settings.json` don't take effect, and the desktop app remembers the mode picked per folder, which outranks a `defaultMode` in the project's settings. So each developer picks it, in the mode selector or in their own `~/.claude/settings.json` ([permission modes](https://code.claude.com/docs/en/permission-modes)).
- Forks are off (`CLAUDE_CODE_FORK_SUBAGENT` is `0`): a fork receives its parent's exact tool pool, so a fork of Conductor could edit code. With fork mode off, Claude can also wait for a worker's result ([sub-agents](https://code.claude.com/docs/en/sub-agents)).
- Plugin-shipped agents ignore the frontmatter fields `permissionMode`, `hooks` and `mcpServers` ([sub-agents](https://code.claude.com/docs/en/sub-agents#supported-frontmatter-fields), [plugin agents](https://code.claude.com/docs/en/plugins/components#frontmatter-fields-in-plugin-agents)).

**In short:** safe defaults (push and merge behind the developer's approval, secrets blocked), with the permission mode left to each developer.

## 11. Distribution

Built: [README](../README.md#install) (Install, Update), [plugin.json](../plugin/.claude-plugin/plugin.json), [conductor.md](../plugin/output-styles/conductor.md), [init-harness](../plugin/skills/init-harness/SKILL.md), [CLAUDE.md](../CLAUDE.md) (repo layout, marketplace).

Why a copy of `plugin/` in each project (`.claude/skills/web-harness/`): a plugin enabled only in the project's settings needs a per-machine install (test 16 in [tests.md](tests.md)); the copy loads once the folder is trusted, with no install (test 17). The hooks fire and Conductor loads from it (test 18). A new session is what runs the SessionStart hook (its sources are startup, resume, clear, compact and fork, [hooks](https://code.claude.com/docs/en/hooks#sessionstart)).

- A plugin may ship skills, agents, hooks, MCP, output styles and `bin/`. It cannot ship permissions, model or effort settings, and its `CLAUDE.md` is not loaded. Hence the project files are written into the project by `/init-harness`, and Conductor ships as an output style.
- Cloud sessions do not load plugins declared in repo settings ([cloud environments](https://code.claude.com/docs/en/cloud-environments#what-carries-over-from-your-setup)). The in-repo copy declares nothing in settings; whether a cloud session loads it is untested.

**How Conductor loads.** `keep-coding-instructions: true` keeps Claude Code's built-in software engineering instructions, which a custom style leaves out by default ([output styles](https://code.claude.com/docs/en/output-styles)).

- Plugins ship output styles in an `output-styles/` directory. The docs show the `<plugin>:<name>` form only in the `/output-style` picker; it works as the `outputStyle` setting's value too (test 7).
- `force-for-plugin` exists, but it isn't used: another plugin could force its own style, and forcing overrides the user's `outputStyle` setting.
- There is no documented size cap. A SessionStart injection is capped at 10,000 characters ([context window](https://code.claude.com/docs/en/context-window#what-survives-compaction)), which is why Conductor stopped being injected. The style is still kept tight.
- The style doesn't apply to subagents, which run their own system prompt. The workers carry their own rules in their agent files and `write-code`; the output style never needs to reach them.
- `${CLAUDE_PLUGIN_ROOT}` isn't substituted in a style, so the style names skills and workers by name and doesn't link to plugin files.
- Edits to a style file need a restart: Claude Code reads style files at startup. Whether `/reload-plugins` re-reads them is test 8.

**In short:** the plugin ships behaviour (Conductor as an output style, skills, workers, hooks) and fixed project files ship configuration; a project carries its own committed copy of the plugin, updated by replacing the folder.

## 12. Integrations

Built: [web-tester.md](../plugin/agents/web-tester.md) (the built-in browser), [ci.yml](../plugin/skills/kickoff/files/.github/workflows/ci.yml) and the [README](../README.md#install) (MCP servers, the merge method), [skills/pr](../plugin/skills/pr/SKILL.md) (`gh pr create`, `gh pr ready`).

- Built-in browser: the Claude Code app asks the developer per site the first time. The `web-tester` gets all the tools (test 12 in [tests.md](tests.md)); whether the `mcp__Claude_Browser` allow rule spares a prompt stays open there, and whether the rule against `preview_start` with a server name can be a tool restriction is test 14.
- Slack: Conductor messages people (the developer, the lead developer) through a Slack connector (MCP), see [§14](#14-not-included-yet). No work starts from Slack.
- Linear: a Linear MCP server and a trigger to start work, see [§14](#14-not-included-yet).

**In short:** the built-in browser and GitHub (CI, `gh`, merge commit setting) are used; Slack and Linear are in the [not-included list](#14-not-included-yet).

## 13. Testing

Built: [write-code, Tests](../plugin/skills/write-code/SKILL.md#tests) (Vitest, e2e, how tests are written), [pr](../plugin/skills/pr/SKILL.md) (the developer's visual and animation list), [conductor.md](../plugin/output-styles/conductor.md#change-flow) (Machine gate), the `coverage` script ([§3](#3-project-knowledge)).

- Coverage numbers are not a goal.
- Visual and animation checks are the developer's, and Conductor never claims them. Visual testing by agents proved too slow to be the default.

## 14. Not included yet

- Slack connector: Conductor messaging people.
- Linear: MCP and a trigger to start work.
- Automated visual and animation testing.
- A Stop hook that enforces the Machine gate and the change flow, if testing shows Conductor ending work early.
- Accessibility-check skill, to design later. Possible reference: https://github.com/stark-contrast/stark-ai-plugin.

## 15. Open items

- Whether a cloud session loads the in-repo copy of the plugin (untested).
- How the PreToolUse hook resolves an implicit dataset: read `sanity.cli.ts` or env, or always treat as protected (treated as protected for now).
- How the PreToolUse hook reads the target environment of Dato commands: the CLI docs show environments as positional arguments and no `-e/--environment` flag.
- Whether the PreToolUse hook also recognises direct HTTP writes to the CMS APIs (`curl`, `fetch`).
- `parseCommand` in `shared/shell/parse.mjs` marks a command run inside a substitution with an `isSubstitution` property on its word array: a `{ words, isSubstitution }` object per command would be plainer, at the cost of touching both guards and their tests.

**Tests to run**: in [tests.md](tests.md), with their results.
