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
| 7 Workers & briefs | `agents/`: one file per worker, carrying its brief format and, for the reviewer, its checklist |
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

## 1. Overview

| Step | What happens | Who |
|---|---|---|
| SessionStart hook | Gives Conductor the git email and regenerates `status.md` and `coverage.md`; says so when the harness isn't initialised or Conductor isn't the active output style | Hook; Conductor and developer read the files |
| Set up the project (once) | `/init-harness` deploys the project files, then the developer starts a new session at the repo root and runs `/kickoff`: the brief, approved by the lead developer, then the stack fit check, which writes `harness-fit.md`, approved by the lead developer too, and the fit it describes (§8) | The developer runs both; the main agent does the work |
| Agree the change | In chat: Conductor asks what it needs, restates the outcome and gets an explicit yes. Big work is planned with Claude Code's plan mode and broken into smaller changes and PRs | Conductor and developer |
| Branch | Before the first commit Conductor proposes a branch name and switches to it once agreed | Conductor and developer |
| Build | Brief, `implementer`, `tester` (new or changed tests) and `web-tester` (browser check) only when needed, Machine gate, commit once the developer says so (§4) | Conductor and workers |
| `/pr` | Draft stage: the full gate, the developer's own checks, the briefing, a `pnpm status` commit and a draft PR for humans to review. Ready stage, once the PR is validated: simplify, review and its fixes first, then the same, and the PR marked ready (§6, §8) | The developer runs it; Conductor does the work |
| Open the PR | On the developer's explicit request Conductor pushes the branch and opens a draft PR with the briefing as description, and later marks it ready | Conductor; humans merge |
| Any step | May hit a human gate: Conductor stops, asks, and records a decision or a question | Humans |

| Layer | Lives in | Carries |
|---|---|---|
| Plugin `web-harness` | This repo, `packages/web-harness/plugin/`; each project carries a copy in `.claude/skills/web-harness/` (§11) | `output-styles/conductor.md`, skills, workers (agents), hooks, scripts (the hooks' and the `status` and `coverage` scripts, §3); `skills/init-harness/files/` holds the files `/init-harness` writes, `skills/kickoff/files/` the lint config templates and the CI workflow `/kickoff` writes |
| Project files | The project repo; written into the project by `/init-harness` and `/kickoff` | `CLAUDE.md` (an index), `.claude/settings.json` and `launch.json`, the `.project/` skeleton and config, the `status` package.json script; from `/kickoff`: `brief.md`, `harness-fit.md`, the lint configs, the CI workflow. `.project/` holds only records, config, `brief.md`, `harness-fit.md`, `launch.md` and the generated files: no scripts |

The scope is in the [README](../README.md). The split exists because of plugin limits (§11). The project files are fixed, not generated. The plugin isn't split by stack (core, Nuxt, CMS): every project gets the full copy, and `/kickoff` interviews the developer on the project's stack and fits the copy to it, pruning what doesn't fit and adapting the rest (§8).

**In short:** one plugin plus a small fixed set of files written into each project, fitted to the project's stack by `/kickoff`.

## 2. Roles & authority

| Role | Who | Model / effort | Owns |
|---|---|---|---|
| Tech lead | Human | n/a | Final authority across projects; designates each project's lead developers (default: the tech leads); Critical security overrides |
| Lead developer | Human, one or more per project | n/a | With the tech lead, the only ones who can overrule Conductor on the project. Settles client vs tech disagreements with the client side (rule below). Authorizes every write to a protected dataset; unblocks blocking questions on critical decisions (§5); approves project conventions in `CLAUDE.md` (§3) |
| Developer | Human | n/a | Builds the project and creates its knowledge together with Conductor: intent (answers, agreeing the change), the human checks (animation, visual pass), PR review. Owns the understanding of the project |
| Conductor | Main Claude Code session, as the `web-harness:Conductor` output style (§11) | The developer's choice: the harness sets neither (§10) | Talks to the developer; owns the understanding of the repo (code); gates, `.project/` upkeep. Writes `.project/` records itself (`status.md` and `coverage.md` are generated) trivial mechanical edits (a typo, a rename within one file, one config value), the fixes `/simplify` applies at `/pr`, and the file copies, merges and fitting edits of `/init-harness` and `/kickoff` (config included); every other edit goes to a worker. Instructions: [conductor.md](../plugin/output-styles/conductor.md) |
| Workers | Subagents: `implementer`, `tester`, `web-tester`, `reviewer` | Sonnet high | One narrow brief each |

- Authority order on a project: **tech lead > lead developer > Conductor > developers**. Conductor judges which argument is best and outranks developers; the lead developer and the tech lead outrank Conductor the same way.
- Client vs tech disagreements are settled in person by the lead developer with the client side, and reported by developers. Conductor stops and flags them.
- Code architecture (patterns, folders, helpers) is Conductor's call. Software architecture (endpoints, data structures, content model, integrations, contracts between apps and packages) is a human call.
- Identity is the git email only, no name. The SessionStart hook reads `git config user.email`; Conductor uses it and does not ask. It asks once per session only if it is missing or a bot identity (cloud sessions).
- `by:` in a decision or assumption holds the email. If the source isn't a developer (a client, etc.), it is recorded in quotes, e.g. `by: "client: marketing lead"`, and the session's developer is the one relaying it, named in the record's Context.
- `.project/config.json` ([§3](#3-project-knowledge)) tells Conductor who the tech lead and the lead developer are: each key is a list of one or more git emails, and any one of them acts in that role. When one names nobody (an empty list, or a value that is not a list), Conductor asks the developer to name them; filling it is a one-value config edit Conductor may make. Change work waits until `techLead` names someone. Identity is trust-based ([philosophy §10](../docs/philosophy.md#10-trust)).

**In short:** humans decide and approve, the lead developer holds the project's authority, Conductor talks and delegates, workers execute.

## 3. Project knowledge

The principles (two kinds of context, generate what can be derived, no code map) are in [philosophy §2](../docs/philosophy.md#2-knowledge-is-the-foundation). This section is the formats.

One Markdown file per entry, with flat frontmatter, so merges don't conflict. Ids are the creation date plus a slug (`YYYYMMDD-slug`), never a counter: two branches would otherwise create the same number. The file name is `<id>.md`.

| File | Format | Owner | Content |
|---|---|---|---|
| `brief.md` | Markdown, flat frontmatter | Written by `/kickoff`; the lead developer approves | Business context only: What, Why, For whom, Quality priorities (visual, performance budgets, SLAs), Constraints, Out of scope. Drafted by Conductor from the material and an interview, not transcribed (§8). The README stays the technical index. Frontmatter: `approved-by` (email) and `approved` (date), see below |
| `harness-fit.md` | Markdown, flat frontmatter | Written by `/kickoff`; the lead developer approves | Only the fit of the harness to the project's stack, headed `# Harness fit`. It opens with a line saying that its harness paths are in the harness's full copy (`plugin/`) and that `.project/`, `.claude/` and `CLAUDE.md` paths are project files `/init-harness` deployed: a standing recipe each update re-applies to a fresh copy, not a log. Then one nested bullet per part: the part in bold, Keep, Prune or Adapt, what it assumes and the change; no table. The first bullet is the Adapt of `.project/config.json`, whose change gives `protectedDatasets`, `resolutions` and `expectedScripts`. The stack itself isn't in it: the README holds the stack facts, ADRs the stack choices and question records the items not decided yet (§8). Same frontmatter as the brief. Nothing is applied before it is approved, and a re-run reads it (§8) |
| `decisions/<id>.md` | Markdown, frontmatter + 4 sections | Conductor writes, human decides | ADR (§5). A replaced record is deleted in the commit that adds the new one; git keeps the old one |
| `questions/<id>.md` | Markdown, frontmatter + `## Question`, `## Blocks` (blocking only), `## Context` and `## Options` | Conductor | Only questions not answered in chat are written; a resolved one is deleted. Every TODO and FIXME in the code, tests aside, is one (the workers report the TODOs they add; TODOs on one decision share a record, whose Context names their files), and its TODO stays until the change that answers it. Frontmatter: `id`, `to` (`developer`, `lead-developer`, `tech-lead`, or a `roleType` listed in the `roles` of `config.json`), `blocking` (`true` or `false`), `ref` (optional: a decision or assumption id, or a path), `date`. Body: `## Question` (the question), then, when `blocking` is `true`, `## Blocks` (the work stopped until it is answered: the task, files or features, and what can go on meanwhile), then `## Context` (what led to it, what it affects, what was already checked: enough to answer without the chat), then `## Options`: 1 to 3 proposed solutions as a numbered list, each `1. **<option>**` with two sub-bullets: `- Confidence: <level>` (e.g. `- Confidence: 🟢 high`; levels: [§5](#5-decisions--confidence)) and `- Risks:` with one sub-bullet per risk |
| `assumptions/<id>.md` | Markdown, frontmatter + `## Assumption` and `## Context` | Conductor | A non-critical decision not settled, built on. Frontmatter: `id`, `by` (`conductor`, or the email of the unsure human), `to` (who can confirm; same values as a question, a `roleType` included), `files` (space-separated paths), `date`. Body: `## Assumption` (the change made and what it rests on), then `## Context` (what led to it, what it affects, what was already checked: enough to confirm or reject it without the chat). Deleted when confirmed; when rejected, the change is reverted or redone as a new change, and the record is deleted too |
| `config.json` | JSON | Lead developer; the tech lead designates `leadDeveloper` | Exactly `techLead` and `leadDeveloper` (each a list of one or more git emails, any one of which acts in that role; a value that is not a list of strings names nobody), `protectedDatasets` (`/kickoff` defaults it by the CMS it settles: Sanity `["production"]`, Dato `["main"]`, both or unclear `["production", "main"]`; `cms-guard` falls back to `["production", "main"]` when there is no config), `resolutions` (widths in px of the visual pass; default `[375, 1200, 1440, 1920]`), `expectedScripts` (the `package.json` script names the project is expected to have: a list, default `[]`, which `/kickoff` sets to the stack's, by default `lint`, `lint:fix`, `typecheck`, `test` and `test:e2e` adapted to it) and `roles` (the people a question or assumption can be addressed to: a list of objects like `{ "roleType": "designer", "identifier": "jane@example.com" }`; `roleType` is required, `identifier` (an email or a name) is optional, and several entries may share a `roleType`; default `designer` (the UI/UX designer) and `client`, without identifiers). `/init-harness` writes the file with the tech lead, the lead developer and the roles; `/kickoff` proposes `protectedDatasets`, `resolutions` and `expectedScripts` in the `.project/config.json` bullet of `harness-fit.md` and writes them here once it is approved, keeping the other keys |
| `launch.md` | Markdown, committed | `/launch-check` (not built yet) | The go-live checklist (§8). Each re-run updates it; every item is marked done, pending or the developer's to do |
| `status.md` | Markdown, generated by a script, committed | Script only; never hand-edited | See below |
| `coverage.md` | Markdown, generated by a script, committed | Script only; never hand-edited | See below |

Developers may also edit `.project/` by hand: it is shared with Conductor, and such edits aren't flagged. There is no README list of "decisions not to revert": an ADR is the record.

The brief and `harness-fit.md` are each approved by a lead developer (any one of the `leadDeveloper` list in `config.json`, matched to the session's git email) with an explicit yes in chat. `approved-by` and `approved` stay empty until then; Conductor fills them and commits. A developer who isn't a lead commits the file unapproved and stops. Any change to a file clears its two fields, and it needs the lead developer's approval again. An approval doesn't count while `leadDeveloper` names nobody. Conductor does no change work until both are approved and `techLead` names someone (§4), and the kickoff gate hook (§9) asks before an edit of any file but the setup ones until then. `status.md` shows their state.

The frontmatter stays flat (no nesting): the scripts read it with a simple parser. Every part of a record body is a `##` section, in the order the table above lists them, never a frontmatter field.

The harness expects the `package.json` scripts named in `expectedScripts` of `config.json`. `/kickoff` proposes the list, and the lead developer approves it with the rest of the fit; applying the fit writes it into `config.json`, then adds each script of the list the root lacks and allows each one `.claude/settings.json` doesn't allow yet (§10), so the fit needs no line for it. A missing key or an empty list means no scripts are expected, and nothing is checked until `/kickoff` sets it (a missing `test` is handled in the Machine gate, §6).

The project `CLAUDE.md` sits at the project root, outside `.project/`, and is written by `/init-harness` as an index: "task, then which file to read". It points to `config.json`, the output style, the workers, `status.md` and `coverage.md`, the records, the `write-code` skill and its topic files, and the README (how to run, build and deploy the project, env vars, and whatever else it documents). It also holds the rule-to-enforcement table (`/correct`) and a "Project conventions" section. A company-wide style change edits the `write-code` skill; a convention that differs in one project goes in that project's `CLAUDE.md` under "Project conventions", approved by the lead developer.

`status.md` is generated 100% by a zero-dependency Node script, committed in the PR itself (so it can be checked any time, also on GitHub) and never hand-edited. It is deterministic: no branch, HEAD commit sha or timestamp, and everything sorted, so regenerating with no real change leaves git clean. It is not injected into context: Conductor reads it at session start, and the developer reads it too. Each entry links to its record, and to the files it names, with paths relative to `.project/` and URL-encoded (a file or `ref` path that doesn't exist is shown as code, with a ⚠️ for a file). The text of records, commits and `config.json` is escaped so Markdown shows it as written (a line break, bold, a list start), except inside backtick code spans, which authors use on purpose. `<`, `>` and the `&` of an entity the author typed (`&lt;`) are written as entities (`&lt;`, `&gt;`, `&amp;`), because a viewer may drop a backslash before them. The lines of a question or assumption bullet are indented under it and each but the last ends with a backslash hard break, so they show on separate lines while the list stays tight. Each emoji has one meaning in `status.md` and `coverage.md`, and in the harness's reports: the list is `plugin/emoji.md`, and a change to an emoji updates it and every place that uses it. A `README.md` in `decisions/`, `questions/` or `assumptions/` is ignored. Sections, each with its source:

| Section | Content | Source |
|---|---|---|
| Kickoff | The first section, headed `## 🧭 Kickoff`, with two bullets, the brief's and the harness fit's approval state. Each is `⚠️` not written yet (run `/kickoff`), `⚠️` awaiting the lead developer's approval, `⚠️` no valid approval date, `⚠️` approved but `config.json` names no lead developer, `⚠️` approved by someone who isn't a lead developer (the lead developers' emails follow), or "Approved by" the email "on" the date. A third `⚠️` bullet follows while `config.json` names no `techLead`, which the kickoff gate also waits for | `brief.md`, `harness-fit.md`, `config.json` |
| Waiting on humans | Open questions grouped by `to:` (a `###` heading per recipient), blocking first. Each is a bullet with its linked id and `🚨 **Blocking**` when it is, the text of its `## Question` section under it (its paragraphs joined; the other sections stay in the record), and last its `ref` on its own line: `↪ About <kind>` (decision, assumption, question or file) and a link when the `ref` is the id of a record or a path that exists, else `↪ About` and the `ref` as code. A `to:` that names a `roleType` of `config.json` shows the identifiers of its `roles` entries after it, sorted: `copywriter (jane@example.com, Joe)` | `questions/`, `config.json` |
| Open assumptions | A bullet each: its linked id, `by`, who confirms it (`to:`, shown like the question groups), then its whole text (its `## Assumption` section, its paragraphs joined, never cut short; the other sections stay in the record) and its files (`📄` links) under it. An assumption has no `ref` | `assumptions/`, `config.json` |
| Decisions | One line per ADR: linked id and title | `decisions/` |
| Out-of-harness changes | Commits since the one that added `.project/config.json` (`git log --diff-filter=A -- .project/config.json`) with no `Task:` or `Setup:` trailer (an empty `Task:` doesn't count as one). Merge commits are ignored (`git log --no-merges`), and so are the bot's and commits that only touch files under `.project/` (the `status.md` commit needs no trailer). Minus the shas named in any `Reviewed:` trailer. A developer's own commit lands here and is reviewed (human gate 17, §6). If the git history can't be read, or is shallow (a shallow clone), the section says so instead of showing "No out-of-harness changes" | git log |
| Checks | Each script in `expectedScripts` of `config.json` that `package.json` lacks (a missing key or an empty list checks nothing; a value that isn't a list of names is flagged, whether or not the fit is approved). Also the `roles` entries of `config.json` the script skipped (no string `roleType`, or a non-string `identifier`), and a `config.json` that is not valid JSON or whose `roles` is not a list. Also a `techLead` or `leadDeveloper` of `config.json` that is not a list of git emails (a missing key names nobody and is not flagged here: the Kickoff section says so). Also each record that doesn't follow its format above: a required frontmatter field that is missing or has an invalid value (`id` is the file name, `date` is `YYYY-MM-DD`, `to` is a built-in recipient or a listed `roleType`, `basis-ref` is required for `evidence` and `stakeholder`), text before the first section, each section its format above requires, with text (`## Blocks` only on a blocking question), and a question's 1 to 3 options each with a confidence level and at least one risk. Each problem is a `⚠️` bullet, and one about a record links it; with none, `✅ All checks pass.` | `package.json`, `config.json`, `decisions/`, `questions/`, `assumptions/` |

`coverage.md` is generated the same way by a second zero-dependency script, `scripts/coverage/index.mjs` in the plugin, so the tester and Conductor can see what the tests already cover before writing more. It reads every `*.test.*` and `*.spec.*` file (`.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.mjs`, `.cjs`) that `git ls-files --cached --others --exclude-standard` lists: tracked and untracked files, never gitignored ones (so `node_modules`, `.nuxt`, `.output` and `dist` are out). It doesn't run the tests. It starts with `🕳️ Gaps` (when there are any): a sentence with the counts, then a `🧪` heading per test file with gaps, linking its path, and one bullet per gap, `📝 **todo**` or `🔧 **fixme**`, with the `describe` titles above it joined by ` › `. Then, grouped by folder (`📁`), per test file (`🧪`, linking the file):

- The app files it imports (`📦`; relative paths and the `~/`, `~~/` and `@/` aliases, shown as written, as code).
- The `/** */` comment at the top of the file: why the file exists and what is left out on purpose, as a block quote. A paragraph that starts with `Why:` or `Left out on purpose:` gets that label in bold. The comment's own Markdown is kept, except raw `<` and `>`; a file with no comment gets a `⚠️` line.
- Its `describe` (Vitest, and Playwright's `test.describe` suites), `it` and `test` titles as a nested list, escaped like the text in `status.md`. Template strings and `.each` titles are shown as written. `it.todo`, `test.todo` and `test.fixme` entries carry `📝 **todo**` or `🔧 **fixme**` and are also listed as gaps; `.skip` and `.only` carry `⏭️ **skipped**` and `🎯 **only**`.

The tester keeps the top comment and the `it.todo`s current; it never edits `coverage.md`. Limits of the parser:

- Parsing is static.
- Tests registered through helper functions are listed where they're defined.
- Workspace packages are left out of the imports lists.
- A conditional `test.skip(cond, ...)` call inside a test body (Playwright's way to skip at run time) isn't a test and isn't listed.

`status.md` and `coverage.md` lifecycle:

| Moment | What happens |
|---|---|
| Session start | The SessionStart hook runs both scripts in parallel, each capped at 20 seconds, and writes the files; it injects nothing from them (§9). Deterministic output makes this harmless: with no real change git stays clean. Never from SessionEnd: its default timeout is 1.5 s and a plugin's hook timeouts don't raise it ([hooks](https://code.claude.com/docs/en/hooks#sessionend)) |
| Every Conductor commit | Conductor runs `pnpm status` before the commit, so the regenerated files go in the commit. A commit that only touches `.project/` needs no trailer |
| `/pr` | After the briefing is written, Conductor runs `pnpm status` and commits the regenerated files, in a commit that only touches `.project/` |
| Just before merging | The developer (not Conductor) brings in the PR's target branch, runs `pnpm status` (always, not only on a conflict), commits if it changed and merges. Other open PRs do the same before they merge. Any conflict in `status.md` or `coverage.md` is resolved by regenerating, never by picking a side |

There is no post-merge GitHub Action: the files travel in the PR, so they are already on the default branch when the PR merges.

Where the scripts live: in the plugin, as the folders `scripts/status/` and `scripts/coverage/` (zero-dependency Node: an `index.mjs` entry plus one module per concern, the code both use in `scripts/shared/`), next to the hooks' scripts. A project's copy has them at `.claude/skills/web-harness/scripts/`: nothing is copied into `.project/`, so replacing the copy updates them. `/init-harness` adds a `status` script to `package.json` (`node .claude/skills/web-harness/scripts/status/index.mjs && node .claude/skills/web-harness/scripts/coverage/index.mjs`), so `pnpm status` works for anyone. `/kickoff` adds each expected script (above) the root lacks as one that does nothing until a package defines it: `turbo run <name>` with the task in `turbo.json` (turbo succeeds when no package has the script, but fails on a task `turbo.json` lacks), or `pnpm -r --if-present run <name>` without turbo; a single package is only reported. Conductor runs `pnpm status`; the SessionStart hook runs the same files from the plugin.

**In short:** intent, decisions and state live in `.project/`; everything derivable is generated or answered on demand.

## 4. Change flow

1. **Start** (SessionStart hook): gives Conductor the git email and regenerates `status.md` and `coverage.md` (§3). Conductor reads `status.md` and mentions the open questions and assumptions. It re-verifies progress the previous session claimed against the code, not the notes. When `.project/` is missing, the hook says the harness isn't set up and suggests `/init-harness` (§9); Conductor does no change work until it runs, and read-only answers are fine. The same goes while `.project/brief.md` or `.project/harness-fit.md` is missing or unapproved (§3): Conductor suggests `/kickoff`, or waits for the lead developer's approval. Change work also waits while `techLead` in `config.json` names nobody: the developer names them. Out-of-harness code, listed in `status.md`, follows human gate 17 (§6).
2. **Agree the change**: in chat, no files. Conductor asks every relevant question before acting, each with its best guess where it has one (the format is under `/kickoff` in §8), then restates the outcome (outcome, user, why now, success, constraints, out of scope) and gets an explicit yes. "Whatever you think" is not a yes. Underspecified work gets questions, not a refusal. Big work is planned with Claude Code's plan mode ([commands](https://code.claude.com/docs/en/commands)) and broken into smaller changes and PRs. Conductor tells the developer to open a new session for each new task, to keep the context clean.
3. **Branch**: before the first commit Conductor proposes a branch name and switches to it once the developer agrees, creating it if needed. It never commits on `main`, `dev` or the default branch, except the `Setup:` commits of `/init-harness` and `/kickoff`.
4. **Build**: brief, `implementer`, `tester`, `web-tester`, Machine gate (§6), commit. The `tester` runs only when the code needs new or changed tests, existing tests that an agreed change of behaviour breaks included. The `web-tester` runs only when a visual or interaction check was explicitly asked for, or a check is easier programmatically than by eye (§13). Before the `web-tester` checks a page, Conductor asks the developer to start the dev servers (`.claude/launch.json`).
   - Commit: nothing is committed until the developer says so, so they review the work as one whole first; then Conductor groups it into logical commits, one theme each (a feature, a refactor it needed, a fix) with its tests and docs, each with the change's `Task:` trailer. Conductor writes every message ([conductor.md](../plugin/output-styles/conductor.md#always)). Conventional Commits, lowercase, with the why in the body when it isn't obvious: `feat: add the site title format helper`. Conductor stages files by explicit path, never `git add -A` or `git add .`. Every harness commit carries a trailer: `Task: <id>` (the change's `YYYYMMDD-slug`, set by Conductor when the change is agreed, e.g. `Task: 20261110-contact-form`), or `Setup: <slug>` for the commits of `/init-harness` and `/kickoff` (`Setup: kickoff`). `Reviewed: <sha> [<sha> ...]` marks the out-of-harness commits whose review a commit closes (§6). Git reads trailers only from the message's last paragraph (`%(trailers)`, which the status script uses), so every trailer, `Co-Authored-By:` included, goes in that one block with no blank line between them: a `Setup:` cut off by a blank line left four harness commits flagged on 2026-12-16. A developer's own commit has none: it is flagged as an out-of-harness change. A commit that only touches `.project/` has no trailer and isn't flagged (the `/kickoff` brief and harness fit commits carry `Setup: kickoff`, so they may land on the default branch): the approval commit of a later change to either, the `/pr` `.project/`-only commit and a pre-merge `status.md` refresh (§3). PRs merge with a merge commit (§12), so the branch's commits land on the default branch as they are, trailers included. Before each commit Conductor runs `pnpm status` and stages `status.md` and `coverage.md` in the same commit when they changed. Commits happen only in the change flow, `/pr`, `/init-harness` and `/kickoff`; the `write-code` skill carries no commit rules.
   - Bugs go the other way round: the `tester` first writes a failing test that reproduces the bug, and its real output goes in the report (that red run is not a failed attempt); then the `implementer` fixes it. The test and the fix are committed together, only once the Machine gate is green (it can't pass a red test, §6).
   - Briefs carry what the worker can't find: for the `reviewer`, the base branch the change started from; for the `web-tester`, the dev server URL (`localhost` and the port in `.claude/launch.json`).
   - Atomization ([write-code](../plugin/skills/write-code/SKILL.md#atomization)): a change that would leave a file holding a second concern carries the split in the `implementer`'s brief, since the file layout is code architecture and Conductor's call (§2). A file that was already long is split as its own change, like any refactor, so the PR's diff stays about what it delivers. The `reviewer` checks it (§7); no lint rule does, because line counts don't measure concerns.
   - A worker's return: Conductor checks it against the diff. For `Blocked:`, a failed Verify or failing tests, it resolves what is missing (from the repo, the records or the developer) and sends a new brief. An attempt is one worker run on the same problem that ends `Blocked:` or failing; two attempts are human gate 14 (§6).
   - Out-of-scope problems are noted, never fixed in the change; refactors are separate changes.
5. **End**: unfinished work is told to the developer in chat; an unfinished task is never committed. The developer runs `/pr` (Conductor can't: §8), which runs the steps listed in §8: a draft stage that opens a draft PR for humans to review and, once the PR is validated, a ready stage that runs the review, so the review happens before the PR is merged. Pending human checks (animation, visual pass) stay listed in the briefing until the developer does them; a change is done without them. The briefing format is `/pr`'s ([§8](#8-skills)). Conductor never merges.
6. **Open the PR**: only on the developer's explicit request. At `/pr`'s draft stage Conductor pushes the branch and runs `gh pr create --draft` into the branch it started from, with the briefing as the description; at its ready stage it pushes and runs `gh pr ready`. All three are `ask` rules (§10): the approval prompt is the explicit request. Force pushes, deletions and pushes to `main`, `dev` or the default branch stay denied (§9).

A PR carries the changes agreed for it. Fixes, refactors or formatting outside them become their own changes, and a change that grows past one reviewable PR is split before it is built, not after.

**In short:** agree the change in chat, build it with gates, and end with the unfinished work told, a briefing written and a PR for humans.

## 5. Decisions & confidence

A decision, an assumption and a question are different things. Two things sort them: whether the matter is critical, and whether a human has settled it. What is critical by default and what is settled are in [conductor.md](../plugin/output-styles/conductor.md#confidence). The outcomes are an ADR (critical, settled), a blocking question (critical, not settled), an assumption (not critical, not settled) or nothing recorded (not critical, settled). Conductor's own confidence is stated as 🟢 high, 🟡 medium or 🔴 low ([conductor.md](../plugin/output-styles/conductor.md#confidence)).

- Conductor challenges answers as described in [conductor.md](../plugin/output-styles/conductor.md#pushback).
- Human-gate items ([conductor.md](../plugin/output-styles/conductor.md#human-gates)) are always asked, never assumed; Conductor decides alone only code architecture ([§2](#2-roles--authority)).
- When a blocking question is answered and settled, the question file is deleted and the ADR is written.
- A write to a protected dataset always needs the lead developer's authorization, and overriding a Critical security finding the tech lead's. The approval is recorded in the ADR (`approved-by`, `approved-on`).
- Reversibility does not change the gate; the `reversible` field only informs the lead developer.

ADR frontmatter, followed by four short sections (Decision, Context, Consequences, Alternatives):

```
---
id: 20261112-form-provider  # YYYYMMDD-slug, the file name without .md
title: ...               # quote it if it contains ": "
by: dev@example.com      # git email of who made the call, or a quoted source: "client: marketing lead"
proposed-by: dev@example.com | conductor
basis: evidence | stakeholder | reasoning  # evidence: a document or data backs it (the client's RFP); stakeholder: a person outside the team decided it; reasoning: the team's or Conductor's judgment alone
basis-ref: <link/path>   # required for evidence (where the document is) and stakeholder (where it was said)
reversible: true | false # information for the lead developer; doesn't change the gate
approved-by:             # lead developer or tech lead (email), when an approval is needed (e.g. protected writes)
approved-on: YYYY-MM-DD  # filled together with approved-by
date: YYYY-MM-DD
---
```

Accepted ADRs are not edited. To change a decision, once the lead developer or the tech lead approves the replacement (human gate 8), delete the old file and add the new record in the same commit. The new record's Decision starts with `Replaces 20261112-form-provider.` The same commit points the other records' links to the old id at the new one, as part of the replacement. Git keeps the old record (`git log --diff-filter=D -- <path>`). This replacement is exempt from the Machine gate's weakening scan (§6); any other edit to an accepted ADR goes to the human gate.

**In short:** doubt is always visible: a critical decision not settled stays a blocking question until the lead developer or tech lead decides, and a non-critical one is built as an assumption that someone can confirm or reject.

## 6. Gates

| Gate | Rule |
|---|---|
| Machine | Conductor runs it before every commit; see below |
| Review | Once, before the PR is merged: when the developer runs `/pr` and the PR is validated (a draft PR whose review decision is approved, or, in a repo without required reviews, the developer says it is; until then the draft PR is for humans to review), before the briefing is written (§4). Reviewer is never the author. After `/simplify`, Conductor runs the `reviewer` worker, which only reports and checks the branch's diff for conformance (§7), and the built-in `/code-review` (always with an explicit level, report only: without one it reuses the last level the developer typed). It runs `/security-review` only when the change touches server routes, forms, auth, env or personal data; it needs an `origin` remote and takes no base: it diffs against `origin/HEAD`, origin's default branch ([commands](https://code.claude.com/docs/en/commands), [errors](https://code.claude.com/docs/en/errors#security-review-fails-without-origin-head)). A PR into `dev` would then also review `dev`'s unmerged work, so when the base isn't the default branch Conductor points `origin/HEAD` at the base (`git remote set-head origin <branch>`) for the review and restores the value it read before (`git remote set-head origin <branch>`, or `--delete` when it wasn't set), even when the review failed: no network needed, unlike `--auto`. While it points at the base, the shell guard reads that branch as the default one: `main` and `dev` stay protected, and nothing is pushed during the review. Findings reach the developer only if reproduced with a command (the rest are dropped, and the count is reported). Conductor shows each with a proposed fix, the developer picks which to fix, and each goes through the change flow before the briefing is written. The reviewer gets the artifact, not the author's claim. The procedure: `skills/pr/review.md` |
| Human | Conductor stops, asks and, if the answer isn't given in chat, writes a blocking question; the list is in [conductor.md](../plugin/output-styles/conductor.md#human-gates) |

**Machine gate** (no commit before it passes; focused tests while working, the full suite before the PR). Conductor runs it and puts the real command output in its report:

- Lint, typecheck, tests: the project's `lint`, `typecheck` and `test` package.json scripts (`lint:fix` is the one agents run while editing). Tests run when the change touches what they cover, and the e2e tests (`test:e2e`) before a PR. With no `test` script, the test step is skipped, and `status.md` lists it under Checks when `test` is in `expectedScripts`; it doesn't fail.
- Weakening scan (diff): a new `eslint-disable`, `@ts-ignore` or `@ts-expect-error`, a `.skip` or `.only`, loosened lint or TS config, deleted tests (not one changed or removed because the agreed behaviour changed), or an edit to an accepted ADR routes to the human gate. The one exception is replacing an ADR: deleting the old file and adding the new one in the same commit, the new Decision starting `Replaces <id>.`, with the other records' links to the old id pointed at the new one (§5).
- Every brief's Verify command defaults to `lint:fix` and `typecheck` of the app, plus `test` when relevant, and e2e before a PR; for the `reviewer`, `lint` instead of `lint:fix`; `none` when no check applies.
- There is no per-task browser smoke check. A page is checked by the `web-tester` only when asked or when a script is the easier way (§13).

**Code changed outside the harness (human gate 17).** A developer's own commit has no trailer and is listed in `status.md`. It needs no separate approval: Conductor analyses it as if it had been made inside the harness. It reviews it against `write-code` and the project conventions, interrogates the developer for the missing context, and adds what is missing (tests, docs, an assumption, or an ADR only if the change is one an ADR is for) as a normal change. The commit that closes that review carries `Reviewed: <sha>`, and `status.md` then stops listing it. History is never rewritten.

The human gate list and who can overrule Conductor on a gate are in [conductor.md](../plugin/output-styles/conductor.md#human-gates). Confidence rules: [§5](#5-decisions--confidence).

**In short:** machines check what can be checked; anything involving judgment, money, data or intent goes to a human.

## 7. Workers & briefs

| Worker | Model | Job |
|---|---|---|
| `implementer` | Sonnet | Executes one task brief. The only worker that may write to the CMS, and only when its brief names the dataset and, for a protected one, says the lead developer authorized the write (§9) |
| `tester` | Sonnet | Writes every new or changed test file the code needs (unit, component and e2e) as documentation, keeping the top comment and `it.todo`s that feed `coverage.md` current; its scope includes the tests README. Writes the failing test that reproduces a bug. Called only when the code needs new or changed tests |
| `web-tester` | Sonnet | Checks the running site in the browser (visuals, interactions, measurements), writes no files and has no CMS tools. Called only when a visual or interaction check was explicitly asked for, or when a check is easier programmatically than by eye (distances, sizes, positions) (§13) |
| `reviewer` | Sonnet | Checks the branch's diff for conformance to `write-code`, the project's conventions (`CLAUDE.md`) and the comment rules; edits nothing (Review gate, §6). Its checklist is in `agents/reviewer.md`; simplification is `/simplify`'s, bugs and security `/code-review`'s and `/security-review`'s |

Keep the set small. Read-only exploration uses Claude Code's built-in `Explore` agent, not a worker of ours ([sub-agents](https://code.claude.com/docs/en/sub-agents)). Plugin workers are named `web-harness:<agent>`, e.g. `web-harness:implementer` ([components](https://code.claude.com/docs/en/plugins/components)). Workers set `effort: high` in their agent frontmatter; without it, a worker takes the session's effort level only when it runs on the session's model ([sub-agents](https://code.claude.com/docs/en/sub-agents)). The `implementer`, `tester` and `reviewer` preload the `write-code` skill through the `skills:` frontmatter; the `web-tester` writes and reviews no code, so it has no `skills:`. The output style doesn't reach workers (§11): each carries its own rules in its agent file.

Workers set no `tools:` allowlist: they inherit the session's tools and restrict them with `disallowedTools` only. An allowlist needs upkeep for every new tool or MCP server and silently breaks workers, for instance by hiding the Claude Code app's built-in browser tools. Every worker disallows `Agent`, because subagents can spawn subagents ([sub-agents](https://code.claude.com/docs/en/sub-agents)). The `tester`, `web-tester` and `reviewer` also disallow the CMS MCP servers: a subagent inherits the parent's MCP tools, and the protected-write hook only sees shell commands (§9), so the MCP route needs its own block. The entries name a server, not a tool: `mcp__plugin_sanity_Sanity` (the Sanity plugin's server), `mcp__Sanity` and `mcp__DatoCMS` (servers a developer adds). A server-level entry (`mcp__<server>` or `mcp__<server>__*`) withholds every tool of that server from a subagent ([sub-agents](https://code.claude.com/docs/en/sub-agents#restrict-which-tools-a-subagent-can-use)); an entry in the server's exact case withholds them all (test 9 in [tests.md](tests.md)); whether the match is case-sensitive isn't documented and stays open there. A CMS server registered under another name isn't covered. With no CMS tools, these workers return `Blocked:` for schema or content facts they need (or note the gap in the report), and Conductor supplies them in the brief. The `web-tester` and `reviewer` write no files, so they also disallow `Edit`, `Write` and `NotebookEdit`.

| Worker | `disallowedTools` |
|---|---|
| `implementer` | `Agent` |
| `tester` | `Agent`, `mcp__plugin_sanity_Sanity`, `mcp__Sanity`, `mcp__DatoCMS` |
| `web-tester` | `Agent`, `Edit`, `Write`, `NotebookEdit`, `mcp__plugin_sanity_Sanity`, `mcp__Sanity`, `mcp__DatoCMS` |
| `reviewer` | `Agent`, `Edit`, `Write`, `NotebookEdit`, `mcp__plugin_sanity_Sanity`, `mcp__Sanity`, `mcp__DatoCMS` |

Brief format, one per worker:

1. Goal
2. Files the task is expected to change
3. Files it must not touch
4. Acceptance
5. Verify command (`none` when nothing applies)
6. Evidence to return: diff summary and command output

Every worker's return ends with `Blocked:`: what is missing and what it tried, `none` otherwise. A worker can't converse, so whatever it would ask Conductor (an ambiguous brief, an area outside its scope, a write the brief doesn't cover, a missing copy or decision, a hook block) comes back there. The `reviewer`'s brief carries the base branch the change started from, which it diffs against.

The `web-tester`'s brief differs: goal, dev server URL (`localhost` and the port in `.claude/launch.json`), pages to check, interactions or measurements to run, viewport widths when relevant, and evidence to return. It returns, per page, the console and network results; per interaction, what it did and what happened (real tool output); and what it did not check. It never claims the animation check or the visual pass.

The files are a scope, not a fence. A worker may also change other files the goal clearly needs and lists each with its reason in its report; it never touches the "must not touch" list and stops and returns `Blocked:` before going outside the task's area (config, shared modules, another feature). `lint:fix` runs repo-wide, so the `implementer` and the `tester` revert its edits outside their scope, or list them in the report when they can't. Conductor owns the code: it reads the diff and the worker's report, checks every changed file against the brief and answers for it. Claims are checked against the diff; concerns and opinions the worker raises are weighed. On `Blocked:`, a failed Verify or failing tests, Conductor resolves what is missing (from the repo, the records or the developer) and sends a new brief. An attempt is one worker run on the same problem that ends `Blocked:` or failing; two attempts: stop and tell the developer (human gate 14).

**In short:** few workers, each with a tight brief and required evidence, and Conductor checks the report against the diff.

## 8. Skills

Plugin `web-harness`. Plugin skills are invoked as `/web-harness:<skill>`; a bare name works only when no other command uses it ([skills](https://code.claude.com/docs/en/skills#how-a-skill-gets-its-command-name)). Every `SKILL.md` sets `name:`, the bare command name is documented only with it. There is no planning skill: developers plan big work with Claude Code's built-in plan mode ([commands](https://code.claude.com/docs/en/commands)). This file and the README use the short names.

Built so far: `/init-harness`, `/kickoff`, `/pr` and `write-code`. The rest are planned.

| Skill | Purpose | Source |
|---|---|---|
| `/init-harness` | A plain deploy: writes only the files that fit any stack into the project: `CLAUDE.md` (an index), `.claude/settings.json` (with `outputStyle`) and `.claude/launch.json` (a template for the dev servers), a `.gitignore` entry for `.claude/settings.local.json`, the `.project/` skeleton (`decisions/`, `questions/`, `assumptions/` with `.gitkeep`, `config.json` with the lead developer and the roles, `designer` and `client` by default) and the `status` package.json script, which runs the plugin's scripts (§3). Re-run after replacing `.claude/skills/web-harness/` with a newer copy: it updates the harness settings and the `status` script, following `.project/harness-fit.md` when that file exists (it doesn't add back a settings rule or a `CLAUDE.md` bullet or section the fit prunes, and doesn't overwrite what it adapts), and the developer then re-runs `/kickoff` to re-apply the fit. The main agent writes the files itself and reads the diff: on the first run the Conductor output style isn't loaded yet, so the skill never relies on it (it inlines the `roles` format, for one). Before writing, it shows the developer the git email the repo commits with, which `/kickoff` matches approvals against, so a work project uses the work email, not a personal one, and asks for the `identifier` of each default role. Its commit step starts with the status command; `pnpm` installs before it runs a script, and the install's `prepare` or `postinstall` can fail until the project's env files (a `.env` beside each `.env.example`) are filled, so when the command fails it stops before staging, shows the output, tells the developer to fill the env files (it never touches `.env` files) and re-run, commits nothing, and reports the Commit as Waiting: the written files stay, and the re-run keeps them. It ends by telling the developer to start a new session at the repo root (`env` and `outputStyle` are read at session start) and run `/kickoff`, and does no further work in that session. Its description also warns that writing `.claude/settings.json` prompts (protected path). Its commit carries a `Setup: init-harness` trailer (§4) | Own |
| `/kickoff` | Runs with the harness deployed and Conductor active, in a new session at the repo root. Brief first, then the stack: it drafts `.project/brief.md` with the developer; once the lead developer approves it, the stack fit check writes the harness fit to `.project/harness-fit.md`, and once the lead developer approves that, the fitting of the project's copy of the plugin (flow below). Re-run with an approved brief, it re-applies the approved fit | Own |
| `write-code` | Web style guide; not user-invocable, preloaded into the `implementer`, `tester` and `reviewer`; `SKILL.md` holds the rules for any code and points to topic files (Vue, SCSS, GSAP, accessibility) read on demand through `${CLAUDE_SKILL_DIR}` links ([substitutions](https://code.claude.com/docs/en/skills#available-string-substitutions)), which a preloaded worker gets as absolute paths and can open (test 1 in [tests.md](tests.md)); topic files name their siblings by file name only; it doesn't restate what the linter fixes; project differences go in the project's `CLAUDE.md` (§3) | Own; tech lead approves |
| `source-driven-development` | Detect versions, read official docs, cite, mark unverified. It holds the official doc URLs the agents fetch, so they don't go in `docs/links.md`: Nuxt https://nuxt.com/docs, Vue https://vuejs.org/guide, Sanity https://www.sanity.io/docs, DatoCMS https://www.datocms.com/docs, GSAP https://gsap.com/docs (all checked to load) | Addy (MIT), adapted to Nuxt, Sanity, Dato |
| `/correct` | Repeated mistake enforced at the highest level (architecture, types, lint and tests, docs last); rule-to-enforcement table in project `CLAUDE.md`. The developer runs it any time; Conductor suggests it when the developer corrects the same kind of mistake a second time, or a review finding repeats across PRs | pstack `correct` (MIT), adapted |
| `/pr` | Run by the developer from the repo root on a feature branch (not `main`, `dev` or the default branch) with no uncommitted work, and with the base branch known: the PR's target (`baseRefName`) when there is a PR, else the branch it was started from, fetched and compared as `origin/<branch>` so a stale local copy doesn't widen the diff. Picks its stage from the branch's PR (`gh pr view --json baseRefName,isDraft,reviewDecision,url`): the draft stage for a branch with no PR or a draft PR that isn't validated, the ready stage for a validated PR. A draft PR is validated when its `reviewDecision` is `APPROVED`, not when it is `CHANGES_REQUESTED` or `REVIEW_REQUIRED`, and when it is empty (a repo without required reviews) only if the developer says so; a PR already out of draft is validated (a re-run). With no `origin` remote or no `gh`, it says so and runs the draft stage, ending with the briefing in chat; the ready stage runs only when the developer says the change is validated. Prepares the PR in this order, where the first steps (`/simplify`, the review and the findings) are the ready stage's alone: `/simplify` on the branch's diff (it applies its fixes, which go through the Machine gate and a commit), then the review: the `reviewer` worker, `/code-review high` (always `high`, report only, never `--fix`) and `/security-review` when the change touches server routes, forms, auth, env or personal data ([§6](#6-gates)). Then the findings: only those reproduced with a command reach the developer, each with a proposed fix; the developer picks which to fix, and each pick goes to the `implementer` with a brief, then the Machine gate and a commit. Then, in both stages, the full Machine gate with real output (`lint`, `typecheck`, `test`, `test:e2e`). Then the developer's own checks: Conductor gives a short list (the pages and interactions to try, the animation check and, for layout or responsive changes, the visual pass at the `resolutions` in `.project/config.json`) and never claims them. Then the briefing (format below), written in chat, with the pending human checks listed, and a `pnpm status` commit that only touches `.project/` ([§3](#3-project-knowledge)). In the ready stage, reminds the developer of the pre-merge step ([§3](#3-project-knowledge)). Ends by asking about the PR, and a yes is the developer's request to push. Draft stage: Conductor pushes the branch (never forcing) and, with no PR yet, runs `gh pr create --draft --base <branch>` into the base branch with the briefing as the description; a draft PR already there gets the push only, and its description is the developer's to update. Ready stage: the push and `gh pr ready`, and Conductor tells the developer which commits came after the validation (the simplify and fix commits), so reviewers can check them before merging; a PR already out of draft gets the push only. A re-run runs the stage again on the branch's diff. Files: `skills/pr/SKILL.md` (checks and flow), `review.md` (simplify, review, findings), `briefing.md` (briefing, status commit, PR opening) | Ideas from pstack |
| `/launch-check` | Go-live checklist: redirects, SEO defaults, prod env and dataset, error pages, project perf targets, developer visual pass at the `resolutions` in `.project/config.json`, domains, integrations and external services still to configure, the CMP, and the checks listed below. Everything is collected into a committed `.project/launch.md` checklist that re-runs update, each item marked done, pending, or the developer's to do | Adapted from Addy (MIT) |

- `/init-harness`, `/kickoff` and `/pr` set `disable-model-invocation: true`, so Claude and the workers can't start them through the Skill tool; only the developer runs them. Conductor's instructions say so ([conductor.md](../plugin/output-styles/conductor.md#where-rules-live)), because these skills' descriptions aren't in its context.
- No CMS skills: the CMS (Sanity or Dato) does not change during a project, so `/kickoff` settles it at project start.
- Built-ins used instead of custom skills: `/simplify` (it applies its fixes; with the `reviewer`, it covers what a change leaves behind in its diff), `/code-review` (report-only, never with `--fix`) and `/security-review`. The docs say Claude can start [`/code-review`](https://code.claude.com/docs/en/code-review-local#let-claude-start-the-review) and [`/security-review`](https://code.claude.com/docs/en/skills#restrict-claudes-skill-access), and list [`/simplify`](https://code.claude.com/docs/en/commands#all-commands) as a bundled skill; they don't say whether a running skill may start them, so `/pr` asks the developer to run one the Skill tool refuses. Repo-wide leftovers (orphan pages, unused locale keys) are not a harness job.
- pstack `principle-prove-it-works` is adopted as a rule, not a skill: reports carry real command output, never a claim.
- Credits and MIT notices of adopted skills: [sources.md](sources.md).

`/pr` **briefing**: written in chat, not to a file, and the PR description when the developer says yes to opening the draft PR. Seven parts: why, what changed, scope, trade-offs (with the reproduced findings the developer left), blast radius (CMS schemas and the queries reading them included), decisions and open assumptions, and verification with real command output and the human checks still pending. The format is in `skills/pr/briefing.md`.

`/kickoff` **flow**, brief first, then stack:

1. **Brief.** It recommends the developer attach the client's brief document to work from. The brief is drafted, not transcribed: a developer's answers are often thin, and a copy of them is no use to Conductor. Conductor drafts each section from the material and the interview, expands it into clear, complete prose, and proposes what is missing (likely goals, audiences, quality priorities, constraints, out-of-scope items), marking each proposal so the developer sees what is proposed and what was given. The developer validates and corrects; an accepted proposal becomes plain text and a dropped one is deleted. `.project/brief.md` holds business context only (§3). The lead developer approves the final text with an explicit yes in chat; Conductor then fills `approved-by` and `approved` and commits. The README stays the technical index.
2. **Stack fit check**, only once the brief is approved. Everything stack-dependent is here: stack detection and the interview on the stack the project uses or will use (framework, language, CMS, styling, tests, lint, CI, hosting), each question with its best guess and informed by the brief, everything asked before anything changes; and the `protectedDatasets`, `resolutions` and `expectedScripts` of `config.json` (§3). A stack choice that is a critical decision gets an ADR (§3), and a stack item not decided yet (hosting) a question record.
3. **Harness fit.** It reads the copy for what each part assumes (output style, agents, skills and their topic files, hooks, project files, lint configs, `protectedDatasets`) and writes `.project/harness-fit.md` (§3): keep what fits, prune what doesn't apply (the DatoCMS parts on a Sanity project; the Vue, SCSS and GSAP topics and the lint configs on a Python server), adapt what applies differently (`config.json` with the config answers, the language's rules, the CI and lint commands). The plugin isn't split by stack (§2): a project of any stack, a non-web one included, gets its own fitted harness. The developer agrees to the file and each non-obvious change, then the lead developer approves it like the brief: a developer who isn't the lead commits it unapproved and stops, and the lead approves it by running `/kickoff` in their own session. Nothing is applied before the approval, and any later edit clears it.
4. **Apply**, from the approved `harness-fit.md`: the fitting of the project's copy of the plugin (`.claude/skills/web-harness/`, §11), the `config.json` answers (`protectedDatasets`, `resolutions` and `expectedScripts`, keeping the other keys), the stack facts the README lacks (the CI provider, say), merged into the README's own sections with the developer's agreement, or a short README with the stack when there is none, a Deployments section near the top of the README with the links that last (each site and its environments, the CMS and shortcuts into it, never a branch or PR preview deploy, which goes stale; they are information, not configuration, so they sit where people look for them, not in `config.json`), the rewrite of what the project kept from its template unless the developer keeps it (the project's name in place of the placeholder names, asked since a name is a fact about the client; the READMEs' text about the template; every TODO and FIXME outside the tests, and every placeholder value nobody has given, as a question record unless it has one; app code through the `implementer`; the CI's fake env values stay), the expected `package.json` scripts and their allow rules in `.claude/settings.json`, the ESLint and Stylelint setup (Lint config and Stylelint, below), the CI workflow, and the dev server names and ports in `.claude/launch.json` (§10). A pruned hook's `hooks.json` entry goes first, and its scripts only after the developer reloads the plugin: the session keeps the hooks it loaded at start, and a hook whose script is gone blocks every tool it matches (`onFailure: block`).
5. **Commit.** `Setup: kickoff` ([§4](#4-change-flow)). The fit is in `harness-fit.md`, so the commit body needs only the why. Like every `Setup:` commit, it may land on the default branch.
6. **App code**, after the commit. Each change a stack choice needs (removing the unused CMS, i18n) is in the `## Consequences` of the ADR that records the choice, not in the fit, a standing recipe where it would go stale once done; a choice with no ADR has its change in the kickoff report, agreed in chat. Each goes through the normal change flow: the `implementer`, the Machine gate (§6) and its own `Setup: kickoff` commit. A new session doesn't load `/kickoff`, so the brief of a session started for one of these changes says to read the skill's App-code changes section first.
7. **Re-run** with an approved brief: it compares the updated copy with the approved `harness-fit.md` first, and the fit's `config.json` bullet with the current `config.json`. It asks only about parts new in the copy and about each differing config value, and adds the answers to the fit; that edit clears the approval, so the lead developer approves again. Then it applies the approved fit once. A brief that changed since is unapproved again, so step 1 comes first.

**Questions** to the developer, in `/kickoff` and everywhere else, are a numbered list: each item is the question in bold, then nested bullets with bold labels, `**Best guess** <confidence>: <answer>` (the level first, so it never wraps onto a line alone) and `**Why it matters:** <what the answer changes in the project>`. A choice between options uses the shape of the question records (§3): numbered bold options, each with `Confidence:` and `Risks:` nested bullets. Tables are only for short values, never prose in cells. The rule is in Conductor's Communication section ([conductor.md](../plugin/output-styles/conductor.md#communication)).

The main agent that runs `/kickoff` is Conductor, so the skill may rely on its rules.

**Lint config** (set up by `/kickoff`). The project's ESLint config is the project's existing config plus the agreed rules it lacks (`@nuxt/eslint` and `@stylistic`). The existing config already owns indentation, quotes, semicolons, trailing commas, line length, arrow parens, operator breaks, type-member delimiters and Vue template formatting. The `write-code` skill doesn't restate any of this; agents run `lint:fix` through the brief's Verify command. What the fixer leaves goes to the `implementer` with a brief, and its result goes in the `Setup:` commit. A hit that is necessary (the code is right and the rule can't express it) is reported, not disabled: the developer decides (a new disable is a weakening, §6), and an approved one keeps a disable comment with its reason; the config is never loosened. Placement: if the apps' `eslint.config.mjs` import a shared lint-config package (`packages/linting-config/eslint.mjs`, imported as `@repo/linting-config/eslint`), the rules go there, so every app gets them, and the `'off'` entries they override are deleted from the shared config and every consuming config; otherwise they go in the linted app's `eslint/` folder. Merge steps: [files/eslint](../plugin/skills/kickoff/files/eslint/README.md). Agreed rules:

- Braces: stock `@stylistic` rules, both auto-fixable. `@stylistic/brace-style` with `allman` and `allowSingleLine`: the opening brace goes on its own line, and a block written entirely on one line may stay there. `@stylistic/nonblock-statement-body-position` with `beside`: a statement without braces starts on its condition's line (`if (!navbar) return;`). An earlier local rule that also made a block with a one-line body keep its brace on the statement line was dropped: too complex for what it bought.

```ts
if (x)
{
  doThing();
  doOther();
}
if (x) { doThing(); }
```

- Equality `eqeqeq: ['error', 'always']`; utils as arrow consts `func-style: ['error', 'expression']`; magic numbers `no-magic-numbers` (set `ignore`, `ignoreArrayIndexes`, `enforceConst`; off in test files, whose inputs and expected values are literals).
- No `vue/no-restricted-block` for `style`: a component may have one `<style>` block that binds CSS variables with `v-bind()` (write-code, SCSS), so the block can't be banned.
- Import order: `import-x/order` (eslint-plugin-import-x) with `groups`, `pathGroups` for the aliases and `warnOnUnassignedImports: 'top'` (side-effect imports such as SCSS must come before every assigned import). These warnings are not auto-fixable ([order docs](https://github.com/un-ts/eslint-plugin-import-x/blob/master/docs/rules/order.md)).
- JSDoc: `jsdoc/require-jsdoc` with `publicOnly: true` and `require: { ArrowFunctionExpression: true, FunctionDeclaration: true }`; `jsdoc/require-param` and `jsdoc/require-returns` for the tags.
- Only with type-aware linting: `@typescript-eslint/prefer-nullish-coalescing`, and `@typescript-eslint/naming-convention` with `types` for UPPER_SNAKE constants.
- Object literals, type literals and interfaces: with two or more members, each member goes on its own line and the braces on their own lines, including objects passed as arguments; one with a single member may stay inline or be broken. `@stylistic/list-style` ([docs](https://eslint.style/rules/list-style)) enforces it through its `{}` override with `singleLine: { maxItems: 1 }`, and it enforces the `{ x }` spacing too. Every other list is off: destructuring, imports, exports, enums, arrays, calls, parameters and type parameters keep the project's formatting. It replaces `@stylistic/object-curly-newline` and `@stylistic/object-property-newline`, both deprecated in `@stylistic` 6.0.0.
- Self-closing tags: `vue/html-self-closing` with `html: { void: 'always' }` so void elements are written with a final slash (`<img />`, `<input />`, `<br />`). The rule's default for `html.void` is `"never"`, so the option is required; the rule is partly auto-fixable ([docs](https://eslint.vuejs.org/rules/html-self-closing)).
- Not lintable, so they stay in the skill: SCSS braces (no linter checks them: Stylelint has no stylistic rules beyond the quotes and the line length), the `is-` prefix, JSDoc content.

**Stylelint** (set up by `/kickoff`; files and merge steps in [files/stylelint](../plugin/skills/kickoff/files/stylelint/README.md)). `stylelint-order`, `stylelint-scss` and `@stylistic/stylelint-plugin`, with `postcss-scss` (`.scss`) and `postcss-html` (`<style>` blocks in `.vue`), all imported by the config rather than named as strings (Stylelint resolves a name from the config file it loads, which breaks under pnpm when the config is re-exported from a shared package); no standard or stylistic config beyond the rules below, so the developer's SCSS brace style is never fought. In a monorepo with a shared lint-config package, the config and the Stylelint dependencies live there (exported as `<package>/stylelint`, next to the ESLint config) and every package with styles re-exports it from a one-line `stylelint.config.mjs`; otherwise they sit in the app. Property order: `order/order` puts custom properties first, then blockless `@include`s (so the declarations after them override what they set), then declarations, then block at-rules (`@include fx.breakpoint { ... }`), then nested rules; the rule has its fixer off because the fixer would move an include past the breakpoint blocks that override it; `order/properties-order` follows the agreed order in 15 groups, from `content` to `cursor`, with longhands next to their shorthand (`clip` right before `clip-path`) and unlisted properties free. Banned: `@media` and `@import` (`at-rule-disallowed-list`: breakpoints go through the `fx` mixins and modules use `@use`/`@forward`; `_fx.scss`, which defines the breakpoints, is exempt through an `overrides` entry, and a height query elsewhere needs a disable comment that states why), `!important`, and `overflow-x`, `overflow-y` and a two-value `overflow` (an axis on its own turns the other from `visible` into `auto`, so an element scrolls where nobody asked; not fixable). `reportDescriptionlessDisables` requires that description on every disable comment, and `reportNeedlessDisables` reports a disable that suppresses nothing. Kebab-case: classes, custom properties, and with `stylelint-scss` mixins, functions, `$variables` and placeholders. Double quotes in SCSS and CSS strings through `@stylistic/string-quotes` (the TS/JS rule stays single quotes), and a 95-character line limit through `@stylistic/max-line-length`, the same as ESLint's `max-len` (a URL in `url()` or `@use` is not counted; not fixable, so long selectors are wrapped by hand); both rules have one copy per syntax (`@stylistic/scss/…` for SCSS), so both copies are listed. Correctness: unknown properties and units, invalid hex, empty blocks, unspaced `calc()` operators, duplicate properties (a fallback right before the property it backs up is allowed), and the SCSS-aware `scss/at-rule-no-unknown` and `scss/no-global-function-names`; `no-descending-specificity` was tried and dropped, because nested state rules trigger it on legitimate code. It is chained into the `lint` and `lint:fix` scripts of every package with styles, so the Machine gate (§6) and CI run it with no new script, and `lint:fix` fixes the property order and the quotes. The `write-code` skill carries no property list.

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

**In short:** a few own skills for the workflow, adapted open-source skills where they fit, built-ins everywhere else.

## 9. Hooks

Hooks are zero-dependency Node `.mjs` scripts: the team uses Windows, WSL and Mac with no central management, and Node is already required. They are registered in `plugin/hooks/hooks.json` in exec form, each with an explicit `timeout` in seconds (the default for a command hook is 600). Each hook is a folder in `plugin/scripts/` that `hooks.json` runs through its `index.mjs` (`session-start/`, `shell-guard/`, `cms-guard/`, `kickoff-gate/`), with its helpers in modules beside it, one concern per module. `shared/` is a module folder, not a hook: the hook plumbing (stdin and stdout, git, paths), `shared/shell/` (the command parser both guards use), the approval and config reading the kickoff gate and the `status` script use, and the code the `status` and `coverage` scripts share. `x` stands for each hook's folder:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node",
            "args": ["${CLAUDE_PLUGIN_ROOT}/scripts/x/index.mjs"],
            "timeout": 30
          }
        ]
      }
    ],
    "PreToolUse": [
      {
        "matcher": "Bash|PowerShell",
        "hooks": [
          {
            "type": "command",
            "command": "node",
            "args": ["${CLAUDE_PLUGIN_ROOT}/scripts/x/index.mjs"],
            "timeout": 10,
            "onFailure": "block"
          }
        ]
      }
    ]
  }
}
```

- `${CLAUDE_PLUGIN_ROOT}` changes per plugin version. `${CLAUDE_PLUGIN_DATA}` survives updates, but it is one folder per plugin per user, shared by all projects, so per-project state doesn't go there ([path variables](https://code.claude.com/docs/en/plugins/components#path-variables-and-persistent-data)).
- The hooks have no dependencies. If one is ever needed: Claude Code installs a plugin's Node.js dependencies only from a `package.json` with a `bun.lock` or an npm lockfile (`package-lock.json` or `npm-shrinkwrap.json`), and skips `pnpm-lock.yaml`; it runs the lockfile's package manager from the user's PATH ([dependencies](https://code.claude.com/docs/en/plugins/loading#node-js-package-dependencies)).
- The SessionStart hook injects short text only: Conductor's instructions are an output style, not injected (§11). It injects `Git email: <email>.` (or `not set`), runs the plugin's `scripts/status/index.mjs` and `scripts/coverage/index.mjs`, in parallel and each capped at 20 seconds, and ignores their output. When a script is missing or fails, it injects one line saying the file wasn't regenerated.
- When the repo has no `.project/`, the hook injects "Harness not initialised: run /web-harness:init-harness" instead of the email and the scripts. The shell guard still runs there.
- Output style check: the hook reads `outputStyle` the way Claude Code resolves settings: the local settings, then the project settings, then the user settings. The project files are read from the folder Claude Code was launched in (a subfolder of the repo, say), not only from the repo root. The first file that sets it wins, and a missing or invalid file sets nothing. When the value isn't exactly `web-harness:Conductor`, it injects a note that Conductor isn't the active output style and the harness rules aren't loaded, with the fix (run `/init-harness` or set the value, then restart). It doesn't read managed settings or the command line, so a style set there still gets the note. The note is the only fallback: the style can't be injected (§11).
- Hooks fail closed. Every PreToolUse hook entry sets `"onFailure": "block"` (Claude Code v2.1.295 or later), and each script exits 2 on any internal error. Without it a hook that crashes lets the tool call run ([hooks](https://code.claude.com/docs/en/hooks)). So `node` must be on the PATH of the environment Claude Code starts from, or every Bash and PowerShell call is blocked; WSL with nvm has it only in interactive shells (README).
- JSON files that start with a UTF-8 BOM (PowerShell 5.1 `-Encoding UTF8` writes one) are read without it, by the hooks and the `.project/` scripts alike.
- Hooks find the project root with `git rev-parse --show-toplevel`, run in the `cwd` of the hook input. `CLAUDE_PROJECT_DIR` points at the original folder, not at a worktree, so it isn't used. The `.project/` paths come from this root.

| Event | Hook | Enforces |
|---|---|---|
| SessionStart | Session start | Injects the git email; runs both plugin scripts (`scripts/status/`, `scripts/coverage/`) in parallel (nothing from them is injected); injects the note when Conductor isn't the active output style. When the repo has no `.project/`, injects only "Harness not initialised" and the style note |
| PreToolUse, matcher `Bash\|PowerShell` | Protected CMS write | Asks the developer (a permission prompt) before a CMS write command that doesn't explicitly name a non-protected dataset or environment, and before `datocms environments:promote`. When the session runs in `bypassPermissions` it denies instead of asking (the hook input's `permission_mode`; untested: test 10 in [tests.md](tests.md)). Both tools are matched because Windows has a PowerShell tool |
| PreToolUse, matcher `Bash\|PowerShell` | Shell guard | Denies reading an env file (`.env`, `.env.*`, `.envrc`) except `.env.example` through the shell (`cat .env`, `Get-Content .env`, and the like), and any `git push` that is a force push, a deletion or a push to `main`, `dev` or the default branch. Other pushes reach the `ask` rule (§10). Permission deny rules alone are easy to get around (§10) |
| PreToolUse, matcher `Edit\|Write\|NotebookEdit` | Kickoff gate | Asks the developer (a permission prompt) before an edit of any file inside the project but the setup files, until `brief.md` and `harness-fit.md` are both approved by a lead developer and `config.json` names a `techLead` (§3). The reason, `Change work waits for the project setup: <problems>`, lists the problems: `.project/config.json names no techLead.` first, then each file that isn't approved, and why. When the session runs in `bypassPermissions` it denies instead of asking. It fails closed like the other guards |

**Protected writes**: a write to a protected dataset or environment, an unknown or implicit one included, happens only with the lead developer's authorization (human gate 12). Three layers back it:

1. The PreToolUse hook (below) turns a shell command that writes there into a permission prompt (`permissionDecision: 'ask'`, [hooks](https://code.claude.com/docs/en/hooks)). Its reason is aimed at the human who sees the prompt: "Approve only if the lead developer authorized this write." The developer approves the prompt only after the lead developer authorized the write in chat.
2. Conductor's instructions send every CMS write through the `implementer`, when its brief names the dataset ([conductor.md](../plugin/output-styles/conductor.md#always)). The `implementer` may write a protected dataset only when the brief says the lead developer authorized it. The CMS MCP servers have no hook, so for an MCP write this chat authorization, before the brief, is the only check.
3. The `tester`, `web-tester` and `reviewer` have the CMS MCP servers in `disallowedTools` (§7).

No token-scoping layer is required: scoping a Sanity token to one dataset needs a custom role, an Enterprise feature ([roles](https://www.sanity.io/docs/user-guides/roles), [custom role with the Access API](https://www.sanity.io/docs/content-lake/build-a-custom-role-with-the-access-api)). A lead developer may still choose one Sanity project per environment, or a Dato role limited to sandbox environments ([DatoCMS roles](https://www.datocms.com/docs/general-concepts/roles-and-permission-system)), on a project where it is worth it. Not breaking production is part of the developer's job; Conductor helps. `protectedDatasets` in `.project/config.json` ([§3](#3-project-knowledge)) names what is protected.

Commands the hook recognises, with `npx`, `pnpm exec` or `pnpm dlx` prefixes:

| Target | Write commands | Dataset or environment |
|---|---|---|
| Sanity CLI | `datasets create\|delete\|import\|copy\|alias ...\|visibility set`; `documents create\|delete`; `migrations run ... --no-dry-run`; `exec ... --with-user-token`; `api` with a non-GET method, `--input` or `data/mutate` | `-d/--dataset` or positional; otherwise the dataset of the CLI config, treated as protected |
| Dato CLI (`datocms`) | `migrations:run` with `--in-place` or `--allow-primary`; `environments:promote\|destroy\|rename\|fork`; `maintenance:on\|off`; `cma:call`; `cma:script` | Environments are positional arguments (`--source` and `--destination` on `migrations:run`); otherwise treated as protected. `environments:promote` is always protected, whatever the environment is called: it makes that environment the primary one, which is a production write |

Sources: Sanity [datasets](https://www.sanity.io/docs/cli-reference/dataset), [documents](https://www.sanity.io/docs/cli-reference/documents), [migrations](https://www.sanity.io/docs/cli-reference/cli-migration), [exec](https://www.sanity.io/docs/cli-reference/exec), [api](https://www.sanity.io/docs/cli-reference/cli-api); DatoCMS [environment, migration and maintenance commands](https://www.datocms.com/docs/cli/environment-migration-and-maintenance-commands), [cma commands](https://www.datocms.com/docs/cli/cli-commands-for-ai-coding-agents).

Known gaps, stated honestly: `pnpm run <script>` wrappers, Node scripts using JS clients, and MCP tools (the CMS MCP servers are blocked for the `tester`, `web-tester` and `reviewer` only, and the built-in browser's `javascript_tool` runs JavaScript in a page) are not caught by the hook. Nothing technical checks who approves the prompt: it trusts the developer at the terminal ([philosophy §10](../docs/philosophy.md#10-trust)). The docs don't say whether a hook `ask` prompts under `bypassPermissions` (the harness never sets it), so when the hook input's `permission_mode` is `bypassPermissions` the hook denies instead of asking, and the developer runs the command themselves once the lead developer has authorized it; whether PreToolUse input carries `permission_mode` at all is untested: test 10 in [tests.md](tests.md), and without the field the gap stays. In `dontAsk` and `-p` runs nobody can answer the prompt, so `ask` fails closed. The developer, not a token, is the last protection for production.

Shell guard: it splits the command into segments (`;`, `&&`, `||`, `|`, newlines) and checks each. A segment whose command is `git` is checked by skipping git's global options (`-C <path>`, `-c <k=v>`, `--git-dir`, `--no-pager`, ...) and testing whether the subcommand is `push`. A push is denied when it is:

- A force push: `-f`, `--force`, `--force-with-lease`, `--force-if-includes` (git accepts any unambiguous prefix of a long option, and so does the guard) or a `+` refspec.
- A deletion: `--delete`, `--prune`, `-d` or a `:branch` refspec.
- A push to a protected branch (`main`, `dev` or the default branch): `--all`, `--branches`, `--mirror`, a refspec whose destination is a protected branch (`main`, `refs/heads/dev`, `HEAD:main`, `<src>:HEAD`), or a bare `git push` (or `git push origin`) while the current branch is a protected one.
- A push whose branch the guard can't tell: a bare push on a detached HEAD, after a directory change in the same command (`cd`, `pushd`, ...), or when the lookup fails. It says to name the branch: `git push origin <branch>`.

`main` and `dev` are always protected (hardcoded), together with the default branch: the one `git symbolic-ref refs/remotes/origin/HEAD` gives, when it is set. Any other push is left to the `ask` rule. A `git push` refspec that holds a variable, a substitution or a brace expansion is denied as one the guard can't tell.

A word that names `.env`, `.env.*` or `.envrc` (any folder, either case), or a glob that can match one (`.en*`, `.??v`, `.e[n]v`), is denied, except `.env.example`; a name that only ends in `.env` (`prod.env`, `process.env`) doesn't count. It is allowed when the segment's command copies, moves, removes, creates or lists the file (`cp`, `mv`, `rm`, `touch`, `ls`, `echo`, and `Copy-Item`, `Move-Item`, `Remove-Item`, `New-Item`, `Get-ChildItem`, `Test-Path`, `Write-Output` with their aliases), loads it into a program (`dotenv`, `--env-file`), or is `git status`, `add`, `rm`, `mv`, `check-ignore` or `ls-files`. Inside a `$(…)` or backtick substitution no command is safe, since another command reads its output. The `Read` tool is covered by the permission deny rule (§10).

Both guards read the command in the syntax of its tool, Bash (POSIX) or PowerShell: quotes, escapes, here-strings and comments follow that shell. A wrapper switches the syntax of what it runs: `bash -c` reads POSIX; `pwsh` or `powershell -Command` (any abbreviation), `iex` and `cmd /c` read PowerShell. A redirect descriptor (`2>&1`) is not an argument, and only the `$(…)` and backtick spans of a double-quoted string are read as commands.

Known limits of the shell guard:

- A bare push is checked against the current branch only. `push.default=upstream` or `matching`, `remote.<name>.push` and `branch.<name>.merge` aren't resolved.
- `GIT_DIR=` env prefixes and a `cd` in an earlier command aren't tracked. A bare push after a `cd` is denied.
- Git aliases, scripts, `git send-pack`, and `gh` or API calls that move refs aren't seen.
- Only `origin` defines the default branch.
- No case normalisation.
- It over-denies glob refspecs, refspecs with a variable, a substitution or a brace expansion (`feat/{a,b}`), and `--tags` while on a protected branch.
- For `.env` files: recursive reads (`grep -r`), scripts that read the file, brace expansion (`cat {.env,x}`) and commands built from variables aren't caught. A runner's flags hide an allowed command, so `pnpm --filter x exec dotenv` and `sudo cp .env x` are denied.
- Not read: `Start-Process -ArgumentList`, `-EncodedCommand`, a script piped to a shell (`… | iex`, `… | bash`) and commands built at run time. `eval` and `iex` are read only when their argument is a literal string.

The hooks are trust-based: they block or prompt on the common cases, not every case, and every rule holds whether or not a hook fires. They don't catch variables, commands built at run time, `Start-Process`, `-EncodedCommand` or a script piped to a shell, and working around a hook is forbidden. The rule is in Conductor's instructions and in every worker's agent file: never work around a hook, a permission rule or a blocked command (escapes, variables, aliases, `eval`, another tool or script). A block is reported to the developer, and by a worker to Conductor.

Kickoff gate: it takes the path of the call (`file_path`, or `notebook_path` for `NotebookEdit`) and resolves a relative one against the hook input's `cwd`. It passes outside a git work tree, without `.project/` and for a path outside the project root, and it leaves the setup files open so `/init-harness` and `/kickoff` can write them: anything under `.project/` and `.claude/`, and the root `CLAUDE.md`, `.gitignore` and `package.json`. Otherwise it checks that `config.json` names a `techLead` (a missing key, an empty list or a value that is not a list of strings is a problem), then reads `brief.md` and `harness-fit.md`, with the code the `status` script also uses (`shared/approval.mjs` and `shared/config.mjs`), so the two can't disagree on what an approval or a tech lead is. It covers the file-editing tools only: shell writes (`echo > file`, `sed -i`, `Set-Content`) aren't parsed, and Conductor's rule of no change work before the approvals (§4) still covers them, as it covers Conductor's own edits (trivial mechanical edits only) and the workers' briefs. The root `package.json` stays open for `/kickoff`, even though it is project code.

**In short:** Node hooks cover session start, protected writes, the shell guard and the kickoff gate, fail closed, and run anywhere Node does; the known limits are listed.

## 10. Settings & permissions

Written into the project by `/init-harness` (plugin limits: §11).

| Setting | Value |
|---|---|
| `outputStyle` | `"web-harness:Conductor"`: selects the plugin's style (§11). The namespaced value works: test 7 in [tests.md](tests.md). The value is case-sensitive: one that matches no style gives the Default style ([output styles](https://code.claude.com/docs/en/output-styles)) |
| `env` | `{ "CLAUDE_CODE_FORK_SUBAGENT": "0" }`: forks off |
| Allow | pnpm scripts (including `pnpm status`; `/kickoff` adds the project's other expected scripts), read-only git, `gh pr view` (the stage `/pr` picks), `git add`, `git commit`, `git switch` (create and switch); every tool of the Claude Code app's built-in browser, the `web-tester`'s page-check tools: `mcp__Claude_Browser` (one server-level rule matches every tool of that server). The Claude Code app still asks the developer per site the first time |
| Ask | `git push`, `gh pr create` and `gh pr ready`: the approval prompt is the developer's explicit request for Conductor to push the branch, open the draft PR and mark it ready (§4). The shell guard still denies force pushes, deletions and pushes to `main`, `dev` or the default branch (§9). Agents never merge |
| Deny | Reading the env files: `Read(.env*)` followed by `Read(!.env.example)` in the same deny list. A deny pattern that starts with `!` is a gitignore negation: it carves the paths it matches out of the rules listed before it, so `.env.example` stays readable ([permissions](https://code.claude.com/docs/en/permissions)). Deny rules are easy to get around, so the shell guard hook enforces the same through Bash and PowerShell (§9) |
| Sandbox | Optional: not supported on native Windows (WSL2, macOS and Linux only) |

- The harness sets no `model` or `effortLevel`: each developer picks them.
- Every allow and ask rule for a shell command is written twice, as `Bash(...)` and `PowerShell(...)`: a `Bash` rule doesn't apply to the PowerShell tool, which has its own permission rules. On WSL, Linux and macOS the PowerShell tool is opt-in.
- The harness sets no permission mode: there is no `permissions.defaultMode` in the project's `.claude/settings.json`. The modes are `default`, `acceptEdits`, `plan`, `auto`, `dontAsk`, `bypassPermissions`. `auto` and `bypassPermissions` set in a project's `.claude/settings.json` don't take effect, and the desktop app remembers the mode picked per folder, which outranks a `defaultMode` in the project's settings. So each developer picks it: the mode selector under the prompt box, or `"permissions": { "defaultMode": "auto" }` in their own `~/.claude/settings.json` ([permission modes](https://code.claude.com/docs/en/permission-modes)). The README says so.
- Forks are off: a fork receives its parent's exact tool pool, so a fork of Conductor could edit code. With fork mode off, Claude can also wait for a worker's result ([sub-agents](https://code.claude.com/docs/en/sub-agents)).
- Agent frontmatter supports `model`, `effort`, `tools`, `disallowedTools`, `permissionMode`, `skills`, `isolation: worktree`, `hooks`, `memory`. Plugin-shipped agents ignore `permissionMode`, `hooks` and `mcpServers` ([sub-agents](https://code.claude.com/docs/en/sub-agents#supported-frontmatter-fields), [plugin agents](https://code.claude.com/docs/en/plugins/components#frontmatter-fields-in-plugin-agents)).
- `.claude/launch.json` is a template for the dev servers (`web` and `cms`); `/init-harness` writes it and `/kickoff` adjusts the script names and ports. The developer starts the servers; workers never start or stop them. `.claude/settings.local.json` goes in `.gitignore`.

**In short:** safe defaults (push and merge behind the developer's approval, secrets blocked), with the permission mode left to each developer.

## 11. Distribution

Plugin `web-harness`, hosted at `github.com/cortvi/ai-plugins` and deployed as a copy of `plugin/` committed in each project, at `.claude/skills/web-harness/`.

Repo layout: the repo is a monorepo of plugins, and this plugin is `packages/web-harness/`. The paths below are relative to it. The repo's `cortvi` marketplace (`.claude-plugin/marketplace.json` at the root) doesn't list this plugin: projects carry a copy of `plugin/` (below).

- `plugin/.claude-plugin/plugin.json`: `name: web-harness`.
- `plugin/`: `output-styles/` (Conductor), `skills/`, `agents/`, `hooks/`, `scripts/` (the hooks' scripts and the `status` and `coverage` scripts, §3). `skills/init-harness/files/` holds the files `/init-harness` writes, and `skills/kickoff/files/` the lint config templates and the CI workflow `/kickoff` writes. Only this folder is loaded by Claude Code.
- The package root: `README.md`, `docs/` (philosophy and links, for humans) and `notes/` (sources and this build spec).

Install:

- Per project: copy `plugin/` into `<project>/.claude/skills/web-harness/` (the folder has `.claude-plugin/plugin.json`) and commit it. Claude Code loads it as the plugin `web-harness` once the developer trusts the folder: no marketplace, no `enabledPlugins` or `extraKnownMarketplaces` keys, no per-machine install. The Claude Code app's plugin list doesn't show it. Names stay namespaced: `web-harness:Conductor`, `web-harness:implementer`, `/web-harness:init-harness`. The copy is always the full plugin, never split by stack: `/kickoff` fits it to the project's stack (§8). Tests 16 and 17 in [tests.md](tests.md); whether the hooks fire and the output style loads in a plugin loaded this way is test 18. A new session is what runs the SessionStart hook (its sources are startup, resume, clear, compact and fork, [hooks](https://code.claude.com/docs/en/hooks#sessionstart)).
- Project files: the copy must be in the project before `/web-harness:init-harness` runs, because that skill is in the plugin. `/init-harness` then writes `outputStyle` and the rest of the settings, tells the developer that any `enabledPlugins` or `extraKnownMarketplaces` entry for `web-harness` is obsolete, and to start a new session and run `/kickoff`. The project `CLAUDE.md` has a Plugin bullet that only covers the case where the plugin didn't load.
- A plugin may ship skills, agents, hooks, MCP, output styles and `bin/`.
- A plugin cannot ship permissions, model or effort settings; its `CLAUDE.md` is not loaded. Hence the project files are written into the project by `/init-harness`, and Conductor ships as an output style. The harness sets no `model` or `effortLevel`: developers choose them (§10).
- Cloud sessions do not load plugins declared in repo settings ([cloud environments](https://code.claude.com/docs/en/cloud-environments#what-carries-over-from-your-setup)). The in-repo copy declares nothing in settings; whether a cloud session loads it is untested.

**How Conductor loads.** Conductor is `plugin/output-styles/conductor.md`, with `name: Conductor` and `keep-coding-instructions: true` (it keeps Claude Code's built-in software engineering instructions, which a custom style leaves out by default). Source: [output styles](https://code.claude.com/docs/en/output-styles).

- Plugins ship output styles in an `output-styles/` directory. A style is selected with the `outputStyle` setting, and `/init-harness` sets `"outputStyle": "web-harness:Conductor"` in the project's `.claude/settings.json`. The docs show the `<plugin>:<name>` form only in the `/output-style` picker; it works as the setting's value too (test 7).
- `force-for-plugin` exists, but it isn't used: another plugin could force its own style, and forcing overrides the user's `outputStyle` setting.
- There is no documented size cap. A SessionStart injection is capped at 10,000 characters ([context window](https://code.claude.com/docs/en/context-window#what-survives-compaction)), which is why Conductor stopped being injected. The style is still kept tight.
- The style doesn't apply to subagents, which run their own system prompt. The workers carry their own rules in their agent files and `write-code`; the output style never needs to reach them.
- `${CLAUDE_PLUGIN_ROOT}` isn't substituted in a style, so the style names skills and workers by name and doesn't link to plugin files.
- Edits to a style file need a restart: Claude Code reads style files at startup. Whether `/reload-plugins` re-reads them is test 8.
- If the style isn't active, the harness rules aren't loaded: the SessionStart hook says so (§9).

Updates:

- Nothing updates on its own: replace `.claude/skills/web-harness/` with a newer copy of `plugin/` and re-run `/web-harness:init-harness`, which updates the settings and the `status` script, skipping what `.project/harness-fit.md` prunes and keeping what it adapts. Then start a new session and re-run `/kickoff`, which compares the new copy with the fit, asks only about the parts new in the copy, and applies the approved fit (§8).
- A new session loads the update; a changed output style needs a restart (above).

**In short:** the plugin ships behaviour (Conductor as an output style, skills, workers, hooks) and fixed project files ship configuration; a project carries its own committed copy of the plugin, updated by replacing the folder.

## 12. Integrations

| Integration | Use |
|---|---|
| Built-in browser | The `web-tester`'s page checks run in the Claude Code app's built-in browser (the `mcp__Claude_Browser__*` tools: navigate, read the page, find, click, fill, page script, console and network logs, resize, tabs), against the dev server the developer runs. The Claude Code app asks the developer per site the first time. The `web-tester` opens a page by URL and never starts a server: the tool `preview_start` with a server name starts one from `.claude/launch.json`, so it uses `preview_start` with a `url`, or `navigate`. Needs no install. The `web-tester` gets all of them (test 12 in [tests.md](tests.md)); whether the allow rule spares a prompt stays open there, and whether the server-name rule can be a tool restriction is test 14. |
| MCP servers | Installed per developer through the Claude Code app, ideally through the service's official plugin (the Sanity plugin for a Sanity project). The README says so ([Install](../README.md#install)) |
| GitHub | A CI workflow (GitHub Action) runs lint, typecheck and test with placeholder env values. No Action touches `status.md` or `coverage.md` (§3). Conductor opens draft PRs with `gh pr create --draft` and marks them ready with `gh pr ready` on request (§4). Per project repo setting: the merge method is "Create a merge commit", so the branch's commits, `Task:`, `Setup:` and `Reviewed:` trailers included, land on the default branch as they are (§4) |
| CMS | Sanity or DatoCMS, decided at project start; no CMS skills |
| Slack | Conductor messages people (the developer, the lead developer) through a Slack connector (MCP), see [§14](#14-not-included-yet). No work starts from Slack |
| Linear | A Linear MCP server and a trigger to start work, see [§14](#14-not-included-yet) |

**In short:** the built-in browser and GitHub (CI, `gh`, merge commit setting) are used; Slack and Linear are in the [not-included list](#14-not-included-yet).

## 13. Testing

- Vitest with `@nuxt/test-utils` for logic: composables, query builders, utils, server routes. Components only if they hold logic. Coverage numbers are not a goal. The script is `test`.
- e2e tests (Playwright, or Vitest's `@nuxt/test-utils` e2e where the server HTML is enough) run with the `test:e2e` script, apart from `test`. The `tester` writes them; they are slow, so they run before a PR, not per task (Machine gate, §6).
- How tests are written: [write-code, Tests](../plugin/skills/write-code/SKILL.md#tests). `.project/coverage.md` shows what the tests already cover (§3).
- Visual and animation checks are the developer's. At `/pr`, after the full gate, Conductor gives the developer a short list: the pages and interactions to try, the animation check and, for layout or responsive changes only, the visual pass at the `resolutions` in `.project/config.json` (§4). Conductor never claims them, and they stay pending in the briefing until done. Visual testing by agents proved too slow to be the default.
- The `web-tester` measures only when asked, or when a script is easier than the eye (distances, sizes, positions), in the Claude Code app's built-in browser. It never starts a server: the developer runs them.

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
