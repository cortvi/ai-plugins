# Design

The build spec for the plugin. As each part is implemented in its plugin file (`conductor.md`, a skill, an agent, a hook, `skills/init-harness/files/`), it moves there and is deleted from this file. What stays here is what is not built yet.

The why is in [philosophy.md](../docs/philosophy.md), and what Conductor always follows is in [conductor.md](../plugin/conductor.md). Terms are in the [README glossary](../README.md#glossary). Claude Code facts are checked against the [Claude Code docs](https://code.claude.com/docs/en/) and linked inline. The pages a user needs are in [links.md](../docs/links.md). Anything unverified is under [Open items](#15-open-items).

## Where each part goes

| Design section | Target in `plugin/` |
|---|---|
| 1 Overview | README (workflow, layers); the rest is covered by the rows below |
| 2 Roles & authority | `conductor.md` (role, authority, identity); worker models and effort in `agents/`; `config.json` in `skills/init-harness/files/` |
| 3 Project knowledge | Each `.project/` file format goes to the skill that writes it: `brief.md` to `skills/kickoff`, `spec.md` to `skills/spec`, `plan.md` to `skills/plan`. `CLAUDE.md`, `config.json`, the `status.md` script and the GitHub Actions (status and CI) to `skills/init-harness/files/`. `status.md` lifecycle to the Stop and SessionStart hooks |
| 4 Session lifecycle | Start to the SessionStart hook; Specify to `skills/spec`; Plan to `skills/plan`; Build loop to `skills/build` and the Stop hook; End to `skills/pr` and the Stop hook |
| 5 Decisions & confidence gate | Confidence and blocking rules: `conductor.md`. Decision record format and the blocked flow: the skill that writes records |
| 6 Gates | Ready gate to `skills/spec`; Machine and Review gates to `skills/build` and the Stop hook; Human gate (rule and list): `conductor.md` |
| 7 Workers & briefs | `agents/`: one file per worker, carrying its brief format |
| 8 Skills | One `skills/<name>/` folder per row; credits stay in `notes/sources.md` |
| 9 Hooks | `hooks/` and `scripts/` |
| 10 Settings & permissions | `skills/init-harness/files/` (`.claude/settings.json`) and README (managed settings) |
| 11 Distribution | README and `skills/init-harness/files/`; the manifests at the repo root and in `plugin/` |
| 12 Integrations | README (Chrome DevTools MCP install); the GitHub Action in `skills/init-harness/files/` |
| 13 Testing | `write-code` (Tests) and README (visual pass) |
| 14 Not included yet, 15 Open items | Stay here until resolved |
| Conductor standards (judgment, dependencies, code and minimums, red flags, pushback, communication) | `conductor.md` |
| `/init-harness` project files, lint config (§8) | `skills/init-harness` and its `files/` folder |

## 1. Overview

| Step | What happens | Who |
|---|---|---|
| SessionStart hook | Injects Conductor's instructions and identity; drift-checks `status.md` against git | Hook; Conductor reports the drift |
| `/spec` | Interview until the spec is approved (Ready gate) | Conductor and developer |
| `/plan` | Spec becomes tasks; the developer approves once | Conductor plans, developer approves |
| Build loop | One task at a time: brief, implementer, tester, machine gate, reviewer, commit | Conductor and workers |
| End | `status.md` updated; PR briefing; push and merge | Conductor prepares; humans push and merge |
| Any step | May hit a human gate: Conductor stops, asks, records a decision | Humans |

| Layer | Lives in | Carries |
|---|---|---|
| Plugin `web-harness` | This repo, `plugin/` | `conductor.md`, skills, workers (agents), hooks, scripts; `skills/init-harness/files/` holds the files `/init-harness` copies |
| Project files | The project repo; copied into the project by `/init-harness` | `CLAUDE.md`, `.claude/settings.json`, `.project/` skeleton and config, the status GitHub Action, the CI workflow |

The scope is in the [README](../README.md). The split exists because of plugin limits (§11). The project files are fixed, not generated.

**In short:** one plugin plus a small fixed set of files copied into each project.

## 2. Roles & authority

| Role | Who | Model / effort | Owns |
|---|---|---|---|
| Tech lead | Human | n/a | Final authority across projects; designates each project's lead developer (default: the tech lead); Critical security overrides; client vs tech disagreements (rule below) |
| Lead developer | Human, one per project | n/a | With the tech lead, the only ones who can overrule Conductor on the project. Approves every production write; unblocks `blocked` decisions (§5); approves code changed outside the harness (see [conductor.md](../plugin/conductor.md#human-gates)) and project conventions in `CLAUDE.md` (§3) |
| Developer | Human | n/a | Builds the project and creates its knowledge together with Conductor: intent (answers, spec approval), final visual pass, PR review. Owns the understanding of the project |
| Conductor | Main Claude Code session | Opus, effort medium | Talks to the developer; owns the understanding of the repo (code); specs, plans, decisions, gates, `.project/` upkeep. Never edits code, always delegates. Instructions: [conductor.md](../plugin/conductor.md) |
| Workers | Subagents | Sonnet high; Haiku high for trivial edits and mechanical upkeep | One narrow brief each |

- Authority order on a project: **tech lead > lead developer > Conductor > developers**. The best argument wins; Conductor outranks any developer.
- Client vs tech disagreements are settled in person by the tech lead with the client side, and reported by developers. Conductor stops and flags them.
- Code architecture (patterns, folders, helpers) is Conductor's call. Software architecture (endpoints, data structures, content model, integrations, contracts between apps and packages) is a human call.
- Identity is the git email only, no name. The SessionStart hook reads `git config user.email`; Conductor uses it and does not ask. It asks once per session only if it is missing or a bot identity (cloud sessions).
- `by:` in a decision holds the email. If the source isn't a developer (a client, etc.), it is recorded in quotes, e.g. `by: "client: marketing lead"`, and the session's developer is the one relaying it, named in the record's Context.
- `.project/config.json` ([§3](#3-project-knowledge)) tells Conductor who the tech lead and the lead developer are. Identity is trust-based ([philosophy §10](../docs/philosophy.md#10-trust)).

**In short:** humans decide and approve, the lead developer holds the project's authority, Conductor plans and delegates, workers execute.

## 3. Project knowledge

The principles (two kinds of context, generate what can be derived, no code map) are in [philosophy §2](../docs/philosophy.md#2-knowledge-is-the-foundation). This section is the formats.

| File | Format | Owner | Content |
|---|---|---|---|
| `brief.md` | Markdown | Developer-approved | What, why, for whom; quality priorities for this project (visual, performance budgets, SLAs); constraints; out of scope |
| `specs/NNN-slug/spec.md` | Markdown | Developer-approved | Objective, acceptance criteria, boundaries (always / ask first / never), open questions, status `draft` or `approved`. Approval is recorded in the file. Deleted once its work is merged |
| `specs/NNN-slug/plan.md` | Markdown | Conductor; developer approves once | Vertical-slice tasks, each with its acceptance criteria, the files it touches, a verify command and a status. Tasks are kept small enough for one focused review: bigger tasks are split, risky tasks go first. Deleted together with the spec |
| `decisions/NNNN-slug.md` | Markdown, frontmatter + 4 sections | Conductor writes, human decides | ADR (§5). A replaced record is deleted in the commit that adds the new one; git keeps the old one |
| `questions.md` | Markdown | Conductor | Open questions: blocking or not, addressed to developer, lead developer or tech lead |
| `config.json` | JSON | Lead developer; the tech lead designates `leadDeveloper` | Exactly `techLead`, `leadDeveloper` (emails) and `protectedDatasets` (default `["production"]`; covers Dato environments too, where the default is the primary environment) |
| `status.md` | Markdown, generated by a script, committed | Script; Conductor writes the handoff | See below |

The harness expects `package.json` scripts named `lint`, `lint:fix`, `typecheck` and `test` (a missing `test` is handled in the Machine gate, §6); they are not configured in `config.json`.

The project `CLAUDE.md` sits at the project root, outside `.project/`, and is copied by `/init-harness`. It holds the rule-to-enforcement table (`/correct`) and a "Project conventions" section. A company-wide style change edits the `write-code` skill; a convention that differs in one project goes in that project's `CLAUDE.md` under "Project conventions", approved by the lead developer.

A spec and its plan exist only while their work is unmerged. Lasting choices are decision records or live in the code.

`status.md` is the first thing a developer reads each session. Sections: active specs and task progress (merged specs and plans are gone, so only open work appears); open questions (blocking first); Blocked (critical decisions below high confidence, §5); open low-confidence assumptions; out-of-harness changes; waiting on lead developer or tech lead; short handoff (done / next). Only the handoff is hand-written, between markers, by Conductor.

`status.md` lifecycle:

| Moment | What happens |
|---|---|
| End of work | Written while the agent is still running: Stop hook plus Conductor's end-of-work step. Never from SessionEnd: its default timeout is 1.5 s and a plugin's hook timeouts don't raise it ([hooks](https://code.claude.com/docs/en/hooks#sessionend)), and the handoff needs the model. Committed with the work |
| Session start | No automatic rebuild. A drift check compares it with git; Conductor reports what changed (teammates' commits, out-of-harness edits) and regenerates it |
| PR merged into any base branch | A GitHub Action on `pull_request` closed and merged regenerates it and commits. The script and Action live in the project repo because CI doesn't install the plugin |
| Local `git merge` | The session-start drift check |
| Merge conflict | Resolved by regenerating |

Commits pushed with `GITHUB_TOKEN` don't trigger new workflow runs, so there are no loops. Protected branches may need the bot allowed.

`/explain` lets the developer interrogate any part of the repo in depth using read-only exploration, in the explaining style (see [conductor.md](../plugin/conductor.md#communication)).

**In short:** intent, decisions and state live in `.project/`; everything derivable is generated or answered on demand.

## 4. Session lifecycle

1. **Start** (SessionStart hook): inject Conductor's instructions and identity; drift-check `status.md` against git; detect changes not tied to any task (git vs last recorded state). Conductor re-verifies progress the previous session claimed against the code, not the notes. Out-of-harness code follows the human gates in [conductor.md](../plugin/conductor.md#human-gates).
2. **Specify** (Ready gate): the `/spec` interview asks questions in small batches (via the question dialog), each with Conductor's best guess and confidence. It ends with a restatement (outcome, user, why now, success, constraints, out of scope) and an explicit yes. "Whatever you think" is not a yes. Spec and plan are never written in the same turn.
3. **Plan**: the developer approves the plan once; Conductor then works autonomously until a gate fires. Non-blocking questions are batched at task boundaries.
4. **Build loop** (one task at a time; a loop that keeps going task by task until the plan is done or a gate stops it, driven by the plugin's own Stop hook): brief, implementer, tester, machine gate, reviewer, commit.
   - Commit: Conventional Commits, lowercase, with the why in the body when it isn't obvious: `feat: add the site title format helper`. The build loop is the one place commits happen; the `write-code` skill carries no commit rules.
   - Bugs: reproduce first, commit the failing test before the fix.
   - Out-of-scope problems are noted, never fixed in the task; refactors become separate tasks.
5. **End**: never without `status.md` updated (hook-enforced). Once the work is merged, its spec and plan are deleted. The PR opens with a generated briefing, in summary: Why (the spec and task it delivers), What changed, Scope (including what was deliberately left out), Trade-offs, Blast radius, Decisions recorded, Verification (each acceptance criterion with how it was verified, with real command output). No push, never merge: humans do that.

**One PR is one task** from an approved plan. It contains only that task's changes; fixes, refactors or formatting outside the task become their own tasks. The description follows the briefing in step 5. If a task grows past one focused review, it's split before it's built, not after. `/plan` and `/pr` (§8) link here.

**In short:** specify, get approval, build task by task with gates, and end only with fresh status and a PR for humans.

## 5. Decisions & confidence gate

ADR frontmatter, followed by four short sections (Context, Decision, Alternatives, Consequences):

```
---
id: 0001
title: ...               # quote it if it contains ": "
status: proposed | accepted | blocked
by: dev@example.com      # git email of who made the call, or a quoted source: "client: marketing lead"
proposed-by: dev@example.com | conductor
confidence: high | low
basis: evidence | stakeholder | reasoning | assumption
basis-ref: <link/path>   # required for evidence and stakeholder
critical: true | false
reversible: true | false # information for the lead developer; doesn't change the gate
approved-by:             # lead developer or tech lead (email); filled when a blocked decision is unblocked
approved-on: YYYY-MM-DD  # filled together with approved-by
date: YYYY-MM-DD
---
```

- Conductor challenges answers as described in [conductor.md](../plugin/conductor.md#pushback).
- Confidence applies to answers, and to proposals a human accepted, on questions a human was asked. Human-gate items ([conductor.md](../plugin/conductor.md#human-gates)) are always asked, never assumed; Conductor decides alone only code architecture ([§2](#2-roles--authority)).
- Only well-supported answers are high confidence: a human source who states it without hedging, with the reasoning or a reference recorded (`basis-ref`, or the ADR's Context). A human's own sure reasoning can be high (`basis: reasoning` with a human proposer). A Conductor counter-proposal accepted by a human is recorded as low, however solid. An answer a human gave unsure is low. Everything else is low.
- A non-critical decision answered unsure, or a Conductor proposal a human accepted, proceeds as an open assumption.
- `proposed` means no human has confirmed the decision yet (`by` is empty). A critical decision below high confidence is created as `blocked`, not `proposed`.
- Accepted records are not edited. To change a decision, delete the old file and add the new record in the same commit. The new record's Context starts with `Replaces 0007.` Ids are never reused: the next id is the highest ever used plus 1, and if the highest record was deleted, find it in git history. Git keeps the old record (`git log --diff-filter=D -- <path>`). There is no `superseded` status.
- Critical by default: software architecture (endpoints, data structures, content model, integrations), writes to production data, public URLs and SEO, tracking and privacy, paid services and new vendors, removing features, overriding a Critical security finding.

| | High confidence | Low confidence |
|---|---|---|
| Not critical | Proceed | Proceeds, never blocked; listed in `status.md` as open assumption |
| Critical | Proceeds without lead developer approval, except production writes (always lead developer approval) and overriding a Critical security finding (tech lead only) | `blocked`: Conductor informs the lead developer |

A `blocked` decision:

- Only the lead developer (or the tech lead) unblocks it: by approving it or accepting the risk (recorded), or by giving a well-supported answer, which makes it high. A developer accepting the risk is not enough. Unblocked, it is recorded as `accepted` and `approved-by` and `approved-on` are filled.
- "Informs" means an entry in `.project/questions.md` addressed to the lead developer, and a "Blocked" section in `status.md`.
- Reversibility does not change the gate; the `reversible` field only informs the lead developer.

**In short:** doubt is always visible, and a critical decision below high confidence stays blocked until the lead developer or tech lead decides.

## 6. Gates

| Gate | Rule |
|---|---|
| Ready | No work without an approved spec with acceptance criteria |
| Machine | Stop hook; see below |
| Review | Reviewer is never the author. Built-ins `/code-review`, `/simplify`, and `/security-review` (when touching server routes, forms, auth, env). Findings reach the developer only if reproduced with a command. The reviewer gets the artifact, not the author's claim, max 3 cycles. Tiny diffs (at most 2 files, under 50 lines, no config, auth or data) skip the review fan-out |
| Human | Conductor stops, asks, records a decision; the list is in [conductor.md](../plugin/conductor.md#human-gates) |

**Machine gate** (blocks "done"; focused tests in the loop, full suite at the end):

- Lint, typecheck, tests: the project's `lint`, `typecheck` and `test` package.json scripts (`lint:fix` is the one agents run while editing). With no `test` script, the test step is skipped and noted in `status.md`; it doesn't fail.
- Weakening guard (diff scan): new `eslint-disable`, `@ts-ignore` or `@ts-expect-error`, `.skip` or `.only`, loosened lint or TS config, deleted tests, edits to approved specs or decisions all route to the human gate.
- `.project/` consistency: a task marked done has a matching commit; status is updated.
- Real-page smoke check: opens the pages the task touched and checks for no console or network errors through Chrome DevTools MCP (`list_console_messages`, `list_network_requests`, §12). Green lint, types and tests alone are a stand-in, not proof.

The human gate list and who can overrule Conductor on a gate are in [conductor.md](../plugin/conductor.md#human-gates). Confidence rules for decisions: [§5](#5-decisions--confidence-gate).

**In short:** machines check what can be checked; anything involving judgment, money, data or intent goes to a human.

## 7. Workers & briefs

| Worker | Model | Job |
|---|---|---|
| `implementer` | Sonnet | Executes one task brief |
| `tester` | Sonnet | Writes tests as documentation |
| `reviewer` | Sonnet | Reviews work it did not author (Review gate, §6) |
| `scout` | Haiku | Read-only exploration |
| `chore` | Haiku | Trivial edits from a one-line brief; mechanical `.project/` upkeep |

Keep the set small. Workers set `effort: high` in their agent frontmatter; without it, a worker takes the session's effort level only when it runs on the session's model ([sub-agents](https://code.claude.com/docs/en/sub-agents)). Coding workers preload the `write-code` skill through the `skills:` frontmatter. Per-worker tool lists are an open item.

Brief format, one per worker:

1. Goal
2. Files it may write
3. Files it must not touch
4. Acceptance
5. Verify command
6. Evidence to return: diff summary and command output

Conductor reads the diff and the worker's report. Claims are checked against the diff; concerns and opinions the worker raises are weighed. Two failed attempts on the same problem: stop and replan with the developer.

**In short:** few workers, each with a tight brief and required evidence, and Conductor checks the report against the diff.

## 8. Skills

Plugin `web-harness`.

| Skill | Purpose | Source |
|---|---|---|
| `/explain` | Interrogate any part of the repo | Own |
| `/kickoff` | Interview to `brief.md`, including quality priorities | Own |
| `/spec` | Interview to spec (Ready gate) | Own, ideas from Addy |
| `/init-harness` | Copy the fixed project files into the project (`CLAUDE.md`, `.claude/settings.json`, `.project/` skeleton and config, status GitHub Action, CI workflow) and set up the project's ESLint config (Lint config, below) | Own |
| `write-code` | Web style guide; not user-invocable, preloaded into coding workers; `SKILL.md` holds the rules for any code and points to topic files (Vue, SCSS, GSAP, i18n, server routes) read on demand; it doesn't restate what the linter enforces; project differences go in the project's `CLAUDE.md` (§3) | Own; tech lead approves |
| `/plan` | Spec to vertical-slice tasks, each small enough for one focused review; one PR is one task ([§4](#4-session-lifecycle)) | Own, ideas from Addy |
| `/build` | The build loop with workers | Own, ideas from Addy and pstack |
| `source-driven-development` | Detect versions, read official docs, cite, mark unverified. It holds the official doc URLs the agents fetch, so they don't go in `docs/links.md`: Nuxt https://nuxt.com/docs, Vue https://vuejs.org/guide, Sanity https://www.sanity.io/docs, DatoCMS https://www.datocms.com/docs, GSAP https://gsap.com/docs (all checked to load) | Addy (MIT), adapted to Nuxt, Sanity, Dato |
| `/correct` | Repeated mistake enforced at the highest level (architecture, types, lint and tests, docs last); rule-to-enforcement table in project `CLAUDE.md` | pstack `correct` (MIT), adapted |
| `/pr` | PR briefing; runs `/cleanup` first; one PR is one task ([§4](#4-session-lifecycle)) | Ideas from pstack |
| `/cleanup` | Finds orphan pages, unused locale keys, and dependencies and types left over after a library is replaced. Proposes changes; each needs human approval before it is applied. Runs on command and before every PR. A weekly dry run (report only, no changes) also checks public form endpoints for abuse protection (rate limit or honeypot) and recorded consent. How it is scheduled: [§15](#15-open-items) | Own |
| `/project-setup` | Runs right after `/kickoff`: asks the developer the project's choices, adapts and cleans the code (CMS, i18n, ...). After that the choices are settled | Own |
| `/launch-check` | Go-live checklist, reported to the developer: redirects, SEO defaults, prod env and dataset, error pages, project perf targets, developer visual pass at 5 resolutions, and the checks listed below | Adapted from Addy (MIT) |

- No CMS skills: the CMS (Sanity or Dato) does not change during a project, so `/project-setup` settles it at project start.
- Built-ins used instead of custom skills: `/code-review`, `/security-review`, `/simplify`, `/init`. `/verify` and `/run` are user-only prompt skills and are not used for the smoke check.
- pstack `principle-prove-it-works` is adopted as a rule, not a skill: the real-page smoke check.
- Credits and MIT notices of adopted skills: [sources.md](sources.md).

**Lint config** (set up by `/init-harness`). The project's ESLint config is the project's existing config plus the agreed rules it lacks (`@nuxt/eslint` and `@stylistic`). The existing config already owns indentation, quotes, semicolons, trailing commas, line length, arrow parens, operator breaks, type-member delimiters and Vue template formatting. The `write-code` skill doesn't restate any of this; agents run the `lint:fix` script. Agreed rules:

- Braces: a small local ESLint rule (no stock rule expresses the one-line-body exception or the same-line single statement); auto-fixable. The opening brace goes on its own line (Allman), except when the block's body is exactly one line; then the brace stays on the statement line. A single statement may go without braces only on the same line as its condition (`if (!navbar) return;`).

```ts
if (x) {
  doThing();
}
if (x)
{
  doThing();
  doOther();
}
```

- Equality `eqeqeq: ['error', 'always']`; utils as arrow consts `func-style: ['error', 'expression']`; no `<style>` block `vue/no-restricted-block: ['error', 'style']`; magic numbers `no-magic-numbers` (set `ignore`, `ignoreArrayIndexes`, `enforceConst`).
- Import order: `import-x/order` (eslint-plugin-import-x) with `groups`, `pathGroups` for the aliases and `warnOnUnassignedImports: 'top'` (side-effect imports such as SCSS must come before every assigned import). These warnings are not auto-fixable ([order docs](https://github.com/un-ts/eslint-plugin-import-x/blob/master/docs/rules/order.md)).
- JSDoc: `jsdoc/require-jsdoc` with `publicOnly: true` and `require: { ArrowFunctionExpression: true, FunctionDeclaration: true }`; `jsdoc/require-param` and `jsdoc/require-returns` for the tags.
- Only with type-aware linting: `@typescript-eslint/prefer-nullish-coalescing`, and `@typescript-eslint/naming-convention` with `types` for UPPER_SNAKE constants.
- Object literals: an object with two or more properties puts each property on its own line, including objects passed as arguments; an object with one property may stay inline. `@stylistic/object-curly-newline` with `{ minProperties: 2, multiline: true }` ([docs](https://eslint.style/rules/object-curly-newline)) requires line breaks after `{` and before `}` from 2 properties, and when the object already spans lines; `@stylistic/object-property-newline` with its default options ([docs](https://eslint.style/rules/object-property-newline)) keeps every property on its own line (`allowAllPropertiesOnSameLine` stays `false`). Both apply to every object literal.
- Not lintable by ESLint, so they stay in the skill: SCSS braces and quotes, the `is-` prefix, JSDoc content.

`/launch-check` **checks** (reported to the developer):

1. Every TODO and FIXME left in the code, all of them.
2. Tracking loads only after consent and is off on non-production deploys (previews). The tag or measurement ID belongs to the client. Third-party embeds that load before consent (maps, video, booking iframes) are reported to the developer as a human-gate item (tracking and third-party scripts), never blocked on.
3. Every URL referenced in the document head and structured data resolves (HTTP 200). The social share image is 1200×630.
4. A made-up URL and a bad dynamic param return HTTP 404 with `noindex`, and the URL stays as typed.
5. The sitemap covers every public dynamic route family (CMS slugs included), with hreflang alternates on multilingual sites. `robots.txt` and the sitemap point at the production domain.
6. `.env.example` lists every env var the code reads.

**In short:** a few own skills for the workflow, adapted open-source skills where they fit, built-ins everywhere else.

## 9. Hooks

Hooks are zero-dependency Node `.mjs` scripts: the team uses Windows, WSL and Mac with no central management, and Node is already required. They are registered in `plugin/hooks/hooks.json` in exec form:

```json
"command": "node", "args": ["${CLAUDE_PLUGIN_ROOT}/scripts/x.mjs"]
```

- `${CLAUDE_PLUGIN_ROOT}` changes per plugin version, so durable state lives in `${CLAUDE_PLUGIN_DATA}`, which survives updates ([path variables](https://code.claude.com/docs/en/plugins/components#path-variables-and-persistent-data)).
- The hooks have no dependencies. If one is ever needed: Claude Code installs a plugin's Node.js dependencies only from a `package.json` with a `bun.lock` or an npm lockfile (`package-lock.json` or `npm-shrinkwrap.json`), and skips `pnpm-lock.yaml`; it runs the lockfile's package manager from the user's PATH ([dependencies](https://code.claude.com/docs/en/plugins/loading#node-js-package-dependencies)).
- Conductor's instructions ([conductor.md](../plugin/conductor.md)) are injected by the SessionStart hook. A hook is used because a plugin's `CLAUDE.md` isn't loaded ([components](https://code.claude.com/docs/en/plugins/components#skills)), and running the main thread as a plugin agent (the `agent` key in the plugin's `settings.json`, [default settings](https://code.claude.com/docs/en/plugins/components#default-settings)) replaces Claude Code's default system prompt ([sub-agents](https://code.claude.com/docs/en/sub-agents)).

| Event | Hook | Enforces |
|---|---|---|
| SessionStart | Session start | Injects Conductor's instructions and the git email (stdout or `additionalContext`); drift-checks `status.md` against git; flags changes not tied to any task |
| Stop | Machine gate | Blocks "done" with `{"decision":"block","reason":...}` unless lint, typecheck, tests and the weakening guard pass (§6) and `status.md` is updated. Checks `stop_hook_active`; Claude Code ends the turn after 8 consecutive continuations (the count resets when Claude calls a tool; [hooks](https://code.claude.com/docs/en/hooks#stop-input)) |
| Stop | Build loop | Drives the build loop |
| PreToolUse | Protected CMS write | Blocks CMS write commands unless they explicitly name a non-protected dataset or environment |

**Protected production writes**: two layers plus lead developer approval for any agent write to production:

1. The PreToolUse hook (below).
2. Conductor's instructions forbid scripts that target production ([conductor.md](../plugin/conductor.md#always)).

No token-scoping layer is required: scoping a Sanity token to one dataset needs a custom role, an Enterprise feature ([roles](https://www.sanity.io/docs/user-guides/roles), [custom role with the Access API](https://www.sanity.io/docs/content-lake/build-a-custom-role-with-the-access-api)). A lead developer may still choose one Sanity project per environment, or a Dato role limited to sandbox environments ([DatoCMS roles](https://www.datocms.com/docs/general-concepts/roles-and-permission-system)), on a project where it is worth it. Not breaking production is part of the developer's job; Conductor helps. `protectedDatasets` in `.project/config.json` ([§3](#3-project-knowledge)) names what is protected.

Commands the hook recognises, with `npx`, `pnpm exec` or `pnpm dlx` prefixes:

| Target | Write commands | Dataset or environment |
|---|---|---|
| Sanity CLI | `datasets create\|delete\|import\|copy\|alias ...\|visibility set`; `documents create\|delete`; `migrations run ... --no-dry-run`; `exec ... --with-user-token`; `api` with a non-GET method, `--input` or `data/mutate` | `-d/--dataset` or positional; otherwise the dataset of the CLI config, treated as protected |
| Dato CLI (`datocms`) | `migrations:run` with `--in-place` or `--allow-primary`; `environments:promote\|destroy\|rename\|fork`; `maintenance:on\|off`; `cma:call`; `cma:script` | Environments are positional arguments (`--source` and `--destination` on `migrations:run`); otherwise treated as protected |

Sources: Sanity [datasets](https://www.sanity.io/docs/cli-reference/dataset), [documents](https://www.sanity.io/docs/cli-reference/documents), [migrations](https://www.sanity.io/docs/cli-reference/cli-migration), [exec](https://www.sanity.io/docs/cli-reference/exec), [api](https://www.sanity.io/docs/cli-reference/cli-api); DatoCMS [environment, migration and maintenance commands](https://www.datocms.com/docs/cli/environment-migration-and-maintenance-commands), [cma commands](https://www.datocms.com/docs/cli/cli-commands-for-ai-coding-agents).

Known gaps, stated honestly: `pnpm run <script>` wrappers, Node scripts using JS clients, and MCP tools are not caught by the hook. The developer, not a token, is the last protection for production.

**In short:** Node hooks cover start, stop, the build loop and production writes, and run anywhere Node does; the known gaps are listed.

## 10. Settings & permissions

Copied into the project by `/init-harness` (plugin limits: §11).

| Setting | Value |
|---|---|
| `model` | `"opus"` (Conductor) |
| `effortLevel` | `"medium"` (Conductor) |
| Permission mode | `acceptEdits` |
| Allow | pnpm scripts, read-only git, `git add`, `git commit` |
| Deny | `git push`, reading `.env*` |
| Sandbox | Optional: not supported on native Windows (WSL2, macOS and Linux only) |
| Org managed settings | The tech lead is admin. Used to force-enable the plugin and enforce shared rules so cloud sessions get them too (exact capabilities: [§15](#15-open-items)) |

- Permission modes are `default`, `acceptEdits`, `plan`, `auto`, `dontAsk`, `bypassPermissions`. `auto` and `bypassPermissions` set in the project's `.claude/settings.json` don't take effect; developers may opt into `auto` in their own `~/.claude/settings.json` ([permission modes](https://code.claude.com/docs/en/permission-modes)).
- Agent frontmatter supports `model`, `effort`, `tools`, `disallowedTools`, `permissionMode`, `skills`, `isolation: worktree`, `hooks`, `memory`. Plugin-shipped agents ignore `permissionMode`, `hooks` and `mcpServers` ([sub-agents](https://code.claude.com/docs/en/sub-agents#supported-frontmatter-fields), [plugin agents](https://code.claude.com/docs/en/plugins/components#frontmatter-fields-in-plugin-agents)).

**In short:** safe defaults (edits allowed, push and secrets blocked), with `auto` left to each developer.

## 11. Distribution

Marketplace `cortvi`, plugin `web-harness`, installed as `web-harness@cortvi`, hosted at `github.com/cortvi/web-harness`.

Repo layout:

- `.claude-plugin/marketplace.json`: marketplace `cortvi`, plugin source `./plugin`.
- `plugin/.claude-plugin/plugin.json`: `name: web-harness`.
- `plugin/`: `conductor.md`, `skills/`, `agents/`, `hooks/`, `scripts/`. `skills/init-harness/files/` holds the files `/init-harness` copies. Only this folder is loaded by Claude Code.
- Repo root: `README.md`, `docs/` (philosophy and links, for humans) and `notes/` (sources and this build spec).

Install:

- Team install: the project's `.claude/settings.json` sets `extraKnownMarketplaces` and `enabledPlugins`. It applies after the workspace trust dialog; developers may still need `claude plugin install web-harness@cortvi --scope project`.
- A plugin may ship skills, agents, hooks, MCP and `bin/`.
- A plugin cannot ship permissions, model or effort settings; its `CLAUDE.md` is not loaded. Hence the project files are copied into the project by `/init-harness`, and Conductor's instructions are injected by a hook (§9).
- Cloud sessions do not load plugins declared in repo settings ([cloud environments](https://code.claude.com/docs/en/cloud-environments#what-carries-over-from-your-setup)). In an Anthropic-hosted environment only server-managed settings reach them ([org plugin policy](https://code.claude.com/docs/en/plugins/org#when-each-surface-applies-the-plugin-keys)), hence managed settings (§10).

Updates:

- No `version` in `plugin.json` or in the marketplace entry, so every commit is a new version. With a `version` set, users stay on their cached copy until it changes ([release a new version](https://code.claude.com/docs/en/plugins/host-marketplace#release-a-new-version), [how Claude Code computes the version](https://code.claude.com/docs/en/plugins/loading#how-claude-code-computes-the-version)).
- Auto-update is off by default for third-party marketplaces. The project `.claude/settings.json` turns it on with `autoUpdate` on the `cortvi` entry of `extraKnownMarketplaces` ([settings reference](https://code.claude.com/docs/en/settings-reference#extraknownmarketplaces)):

```json
"extraKnownMarketplaces": {
  "cortvi": {
    "source": { "source": "github", "repo": "cortvi/web-harness" },
    "autoUpdate": true
  }
}
```

- Updates apply on the next launch or with `/reload-plugins` ([when auto-update runs](https://code.claude.com/docs/en/plugins/loading#when-auto-update-runs)). Manual update: `claude plugin update web-harness@cortvi`.
- `claude plugin validate` reports a missing `version` as a warning ([manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference#validate-the-manifest)), and `--strict` turns warnings into errors ([validate](https://code.claude.com/docs/en/plugins/cli-reference#plugin-validate)). Don't run it with `--strict`.

**In short:** the plugin ships behaviour, fixed project files ship configuration, every commit is a new plugin version, and managed settings are the route for cloud sessions.

## 12. Integrations

| Integration | Use |
|---|---|
| Chrome DevTools MCP | Real-page smoke check. Installed per developer, run with `--no-usage-statistics --no-performance-crux`. Claude in Chrome isn't supported in WSL ([docs](https://code.claude.com/docs/en/chrome)) |
| GitHub Actions | Regenerates `status.md` after a merged PR. A CI workflow runs lint, typecheck and build with placeholder env values |
| CMS | Sanity or DatoCMS, decided at project start; no CMS skills |
| Slack | Conductor messages people (the developer, the lead developer) through a Slack connector (MCP), see [§14](#14-not-included-yet). No work starts from Slack |
| Linear | A Linear MCP server and a trigger to start work, see [§14](#14-not-included-yet) |

**In short:** DevTools MCP and GitHub Actions are used; Slack and Linear are in the [not-included list](#14-not-included-yet).

## 13. Testing

- Vitest with `@nuxt/test-utils` for logic: composables, query builders, utils, server routes. Components only if they hold logic. Coverage numbers are not a goal.
- How tests are written: [write-code, Tests](../plugin/skills/write-code/SKILL.md#tests).
- Visual and animation testing is not automated: the developer does a final visual pass at 375, 1200, 1440, 1920 and 3840 px.

## 14. Not included yet

- Slack connector: Conductor messaging people.
- Linear: MCP and a trigger to start work.
- Playwright.
- Automated visual and animation testing.
- Accessibility-check skill, to design later. Possible reference: https://github.com/stark-contrast/stark-ai-plugin.

## 15. Open items

- Org managed settings: exact capabilities on Claude Code for Team.
- How the PreToolUse hook resolves an implicit dataset: read `sanity.cli.ts` or env, or always treat as protected (treated as protected for now).
- How the PreToolUse hook reads the target environment of Dato commands: the CLI docs show environments as positional arguments and no `-e/--environment` flag.
- Whether the PreToolUse hook also recognises direct HTTP writes to the CMS APIs (`curl`, `fetch`).
- Per-worker tool lists.
- Whether a worker with `write-code` preloaded via `skills:` can open the skill's topic files by relative link or `${CLAUDE_SKILL_DIR}`. Not documented ([preload skills into subagents](https://code.claude.com/docs/en/sub-agents#preload-skills-into-subagents)); test it when building the workers.
- How the weekly `/cleanup` dry run is scheduled. Candidates: a Claude Code routine, a desktop scheduled task. Cloud sessions don't load plugins declared in repo settings ([§11](#11-distribution)).
- Where the "last recorded state" for drift detection lives: `${CLAUDE_PLUGIN_DATA}` or `.project/` (likely one of the two).
- How the Stop hook tells a loop run (focused tests) from the end of work (full suite), and how the build loop works within the 8-continuation cap.
- How the Stop hook enforces the real-page smoke check, which runs through Chrome DevTools MCP.
- Branch protection: whether the status Action's bot must be allowed on protected branches (per project).
