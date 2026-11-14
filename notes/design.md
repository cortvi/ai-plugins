# Design

The build spec for the plugin. As each part is implemented in its plugin file (`conductor.md`, a skill, an agent, a hook, `skills/init-harness/files/`), it moves there and is deleted from this file. What stays here is what is not built yet.

The why is in [philosophy.md](../docs/philosophy.md), and what Conductor always follows is in [conductor.md](../plugin/conductor.md). Terms are in the [README glossary](../README.md#glossary). Claude Code facts are checked against the [Claude Code docs](https://code.claude.com/docs/en/) and linked inline. The pages a user needs are in [links.md](../docs/links.md). Anything unverified is under [Open items](#15-open-items).

## Where each part goes

| Design section | Target in `plugin/` |
|---|---|
| 1 Overview | README (workflow, layers); the rest is covered by the rows below |
| 2 Roles & authority | `conductor.md` (role, authority, identity); worker models and effort in `agents/`; `config.json` in `skills/init-harness/files/` |
| 3 Project knowledge | Each `.project/` file format goes to the skill that writes it: `brief.md` to `skills/kickoff`, `spec.md` to `skills/spec`, `plan.md` to `skills/spec-plan`, `decisions/` to `skills/write-adr`. `CLAUDE.md`, `config.json`, the `status.md` script and the CI GitHub Action to `skills/init-harness/files/`. `questions.md` format and the commit trailers: `conductor.md`. The `status.md` script runs in the SessionStart hook and before every Conductor commit, in each skill that commits |
| 4 Session lifecycle | Start to the SessionStart hook; Specify to `skills/spec`; Plan to `skills/spec-plan`; Build loop to `skills/build`; End to `skills/pr` |
| 5 Decisions & confidence gate | Confidence and blocking rules: `conductor.md`. Decision record format (frontmatter fields, sections) and the blocked flow: `skills/write-adr` |
| 6 Gates | Ready gate to `skills/spec`; Machine and Review gates to `skills/build`; Human gate (rule and list): `conductor.md` |
| 7 Workers & briefs | `agents/`: one file per worker, carrying its brief format. The Reviewer checklist goes to `agents/reviewer.md` |
| 8 Skills | One `skills/<name>/` folder per row; credits stay in `notes/sources.md` |
| 9 Hooks | `hooks/` and `scripts/` |
| 10 Settings & permissions | `skills/init-harness/files/` (`.claude/settings.json`) and README (managed settings) |
| 11 Distribution | README and `skills/init-harness/files/`; the manifests at the repo root and in `plugin/` |
| 12 Integrations | README (Chrome DevTools MCP install, GitHub repo settings); the CI GitHub Action in `skills/init-harness/files/` |
| 13 Testing | `write-code` (Tests) and README (visual pass) |
| 14 Not included yet, 15 Open items | Stay here until resolved |
| Conductor standards (judgment, dependencies, code and minimums, pushback, communication) | `conductor.md` |
| `/init-harness` project files, lint config (§8) | `skills/init-harness` and its `files/` folder |

## 1. Overview

| Step | What happens | Who |
|---|---|---|
| SessionStart hook | Injects Conductor's instructions and identity; regenerates `status.md` | Hook; Conductor and developer read the file |
| `/spec` | Interview until the spec is approved (Ready gate); proposes the branch name and switches to it before anything is written | Conductor and developer |
| `/spec-plan` | Spec becomes tasks on the plan's branch; the developer approves once | Conductor plans, developer approves |
| `/build` | One task at a time: brief, implementer, tester, machine gate, reviewer, commit | Conductor and workers |
| End | Handoff written in the plan, with the human checks still pending (§4); `/pr` writes the PR briefing, deletes the plan's spec and plan and refreshes `status.md` (§3); the developer brings in the default branch, pushes and merges | Conductor prepares; humans push and merge |
| Any step | May hit a human gate: Conductor stops, asks, records a decision | Humans |

| Layer | Lives in | Carries |
|---|---|---|
| Plugin `web-harness` | This repo, `plugin/` | `conductor.md`, skills, workers (agents), hooks, scripts; `skills/init-harness/files/` holds the files `/init-harness` copies |
| Project files | The project repo; copied into the project by `/init-harness` | `CLAUDE.md`, `.claude/settings.json`, `.project/` skeleton and config, the status script, the CI workflow |

The scope is in the [README](../README.md). The split exists because of plugin limits (§11). The project files are fixed, not generated.

**In short:** one plugin plus a small fixed set of files copied into each project.

## 2. Roles & authority

| Role | Who | Model / effort | Owns |
|---|---|---|---|
| Tech lead | Human | n/a | Final authority across projects; designates each project's lead developer (default: the tech lead); Critical security overrides |
| Lead developer | Human, one per project | n/a | With the tech lead, the only ones who can overrule Conductor on the project. Settles client vs tech disagreements with the client side (rule below). Approves every production write; unblocks `blocked` decisions (§5); approves code changed outside the harness, except their own, which the tech lead approves (see [conductor.md](../plugin/conductor.md#human-gates)), and project conventions in `CLAUDE.md` (§3) |
| Developer | Human | n/a | Builds the project and creates its knowledge together with Conductor: intent (answers, spec approval), final visual pass, PR review. Owns the understanding of the project |
| Conductor | Main Claude Code session | Opus, effort medium | Talks to the developer; owns the understanding of the repo (code); specs, plans, decisions, gates, `.project/` upkeep. Writes `.project/` records itself (`status.md` is generated); code, config and tests go to workers. Instructions: [conductor.md](../plugin/conductor.md) |
| Workers | Subagents | Sonnet high; Haiku high for trivial edits and mechanical upkeep | One narrow brief each |

- Authority order on a project: **tech lead > lead developer > Conductor > developers**. Conductor judges which argument is best and outranks developers; the lead developer and the tech lead outrank Conductor the same way.
- Client vs tech disagreements are settled in person by the lead developer with the client side, and reported by developers. Conductor stops and flags them.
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
| `specs/YYYYMMDD-slug/spec.md` | Markdown | Developer-approved | Objective, acceptance criteria, boundaries (always / ask first / never), open questions, status `draft` or `approved`, and `branch:` (the agreed branch, switched to by `/spec` before it writes anything). Approval is recorded in the file. Deleted by `/pr` (§3) |
| `specs/YYYYMMDD-slug/plan.md` | Markdown | Conductor; developer approves once | Frontmatter `status: draft\|approved`, `branch:` (the branch the plan is built on, copied from the spec by `/spec-plan`) and an optional flat `waiting-on:` (a question id like `Q-20261112-form-consent` or a decision id like `20261112-form-provider`): Conductor sets it when the plan stops on a gate or a blocked decision and clears it when resolved; `status.md` reads it. Vertical-slice tasks as checkboxes, `- [ ] T1 title` / `- [x] T1 title`, each with its acceptance criteria, the files it touches and a verify command. Tasks are kept small enough for one focused review: bigger tasks are split, risky tasks go first. Plans are kept small too: one plan is one PR, and each task is its own commit with a `Task:` trailer. A free-text `## Handoff` section holds what can't be derived (gotchas, why a choice was made) and the human checks still pending (§4); what is done, where work stopped and what is next are derived from the checkboxes. The handoff dies with the plan, deleted together with the spec by `/pr` |
| `decisions/YYYYMMDD-slug.md` | Markdown, frontmatter + 4 sections | Conductor writes, human decides | ADR (§5). A replaced record is deleted in the commit that adds the new one; git keeps the old one |
| `questions.md` | Markdown, one line per question | Conductor | Questions are asked in chat; only the unanswered ones are written here. Open questions, blocking or not, addressed to developer, lead developer or tech lead: `- [ ] Q-20261112-form-consent \| blocking \| to: lead-developer \| text \| ADR 20261112-form-provider`. Resolved ones are deleted |
| `config.json` | JSON | Lead developer; the tech lead designates `leadDeveloper` | Exactly `techLead`, `leadDeveloper` (emails) and `protectedDatasets` (default `["production"]`; covers Dato environments too, where the default is the primary environment) |
| `status.md` | Markdown, generated by a script, committed | Script only; never hand-edited | See below |

Developers may also edit `.project/` by hand: it is shared with Conductor, and such edits aren't flagged.

Ids are the creation date plus a slug, never a counter: two branches would otherwise create the same number.

The harness expects `package.json` scripts named `lint`, `lint:fix`, `typecheck` and `test` (a missing `test` is handled in the Machine gate, §6); they are not configured in `config.json`.

The project `CLAUDE.md` sits at the project root, outside `.project/`, and is copied by `/init-harness`. It holds the rule-to-enforcement table (`/correct`) and a "Project conventions" section. A company-wide style change edits the `write-code` skill; a convention that differs in one project goes in that project's `CLAUDE.md` under "Project conventions", approved by the lead developer.

A spec and its plan exist only until `/pr` prepares their PR. Lasting choices are decision records or live in the code.

`status.md` is generated 100% by a zero-dependency Node script, committed in the PR itself (so it can be checked any time, also on GitHub) and never hand-edited. It is deterministic: no branch, HEAD commit sha or timestamp, and everything sorted, so regenerating with no real change leaves git clean. It is not injected into context: Conductor reads it at session start, and the developer reads it too. Sections, each with its source:

| Section | Content | Source |
|---|---|---|
| Work in progress | Every plan in progress, i.e. every approved plan not yet deleted, including one whose tasks are all done (its next step is then the pending human checks and/or `/pr`), so developers can choose what to work on (several can be in progress: a developer may stop on a gate and start another). An approved spec with no `plan.md` yet is listed too, with next step `/spec-plan`. Per plan: its spec and status, the plan's path (`.project/specs/YYYYMMDD-slug/plan.md`), tasks done/total, the next task or step, what it waits on (the question or decision named by its `waiting-on`, if any), and its `## Handoff` quoted, length-capped. Plans Conductor can continue come first, then plans waiting on a human. Specs and plans of PRs already prepared with `/pr` are gone, so only open work appears | `specs/*/spec.md` and `plan.md` (incl. `waiting-on`); decision records; `questions.md` |
| Blocked | Decisions that wait for the lead developer or tech lead (§5) | Decision records with `status: blocked` |
| Waiting on humans | Open questions grouped by `to:`, blocking first, plus approvals pending (draft plans) | `questions.md`; `plan.md` frontmatter |
| Open assumptions | Non-critical decisions below high confidence (§5) | Decision records with `confidence: low`, `critical: false`, not blocked |
| Out-of-harness changes | Commits since the one that added `.project/config.json` (`git log --diff-filter=A -- .project/config.json`) with no `Task:`, `Tweak:`, `Setup:` or `Cleanup:` trailer, read on each commit. Merge commits are ignored (`git log --no-merges`), and so are the bot's and commits that only touch files under `.project/` (the `status.md` commit needs no trailer). Minus those listed in a decision's `covers:`. A developer's own commit lands here and is reviewed (human gate 17) | git log; decision records |
| Checks | Expected `package.json` scripts that are missing (e.g. no `test`), draft specs | `package.json`; `spec.md` frontmatter |

The script reads frontmatter with a simple parser, so frontmatter stays flat (no nesting).

`status.md` lifecycle:

| Moment | What happens |
|---|---|
| Session start | The SessionStart hook runs the script and writes the file; it injects nothing beyond Conductor's instructions and identity (§9). Deterministic output makes this harmless: with no real change git stays clean. Never from SessionEnd: its default timeout is 1.5 s and a plugin's hook timeouts don't raise it ([hooks](https://code.claude.com/docs/en/hooks#sessionend)) |
| Every Conductor commit (`/build`, `/tweak`, `/cleanup`, `/init-harness`, `/project-setup`) | Conductor runs `pnpm status` before the commit, so the regenerated file goes in the commit |
| `/pr` | After the briefing is written, Conductor deletes the plan's spec and plan and runs `pnpm status`, in one commit that only touches `.project/` (no trailer needed: the Out-of-harness changes row ignores such commits). A tweak's own PR has no plan: nothing is deleted |
| Just before merging | The developer (not `/pr`) brings in the default branch, runs `pnpm status` (always, not only on a conflict), commits if it changed, pushes and merges: Conductor never pushes. Other open PRs do the same before they merge. Any conflict in `status.md` is resolved by regenerating, never by picking a side |

There is no post-merge GitHub Action: the file travels in the PR, so it is already on the default branch when the PR merges.

Where the script lives: `/init-harness` copies it into the project as `.project/scripts/status.mjs` (zero-dependency Node) and adds a `status` script to `package.json` (`node .project/scripts/status.mjs`), so `pnpm status` works for anyone. Conductor runs `pnpm status`; only the SessionStart hook calls the same file. Re-running `/init-harness` updates the copied script.

`/explain` lets the developer interrogate any part of the repo in depth using read-only exploration, in the explaining style (see [conductor.md](../plugin/conductor.md#communication)).

**In short:** intent, decisions and state live in `.project/`; everything derivable is generated or answered on demand.

## 4. Session lifecycle

1. **Start** (SessionStart hook): inject Conductor's instructions and identity, and regenerate `status.md` (§3). Conductor reads the file and the hook's line naming the local branches that hold a plan (§9), using both when the developer chooses what to work on; it mentions the open questions addressed to the current identity and, when more than one plan can continue, asks the developer which to continue. It re-verifies progress the previous session claimed against the code, not the notes. Out-of-harness code, listed in `status.md`, follows the human gates in [conductor.md](../plugin/conductor.md#human-gates).
2. **Specify** (Ready gate): the `/spec` interview asks questions in small batches (via the question dialog), each with Conductor's best guess and confidence. It ends with a restatement (outcome, user, why now, success, constraints, out of scope) and an explicit yes. "Whatever you think" is not a yes. Spec and plan are never written in the same turn. Before anything is written, `/spec` proposes the branch name. Once the developer agrees (or when the current branch is wrong for the work), `/spec` switches to that branch, creating it if needed, and the spec records it as `branch:`. `/tweak` outside a plan does the same for its agreed branch.
3. **Plan**: `/spec-plan` copies the spec's `branch:` into the plan's frontmatter; it and `/build` check that the current branch matches it and stop if not. Conductor never commits on the default branch, except the `Setup:` commits of `/init-harness` and `/project-setup`. The developer approves the plan once; Conductor then works autonomously until a gate fires. Non-blocking questions are batched at task boundaries.
4. **Build loop**: `/build` runs the plan task by task until it is done or a gate stops it. Each task: brief, implementer, tester, machine gate (Conductor runs it before the commit; the `tester` does the smoke check, §6), reviewer, commit.
   - Commit: Conductor writes every message ([conductor.md](../plugin/conductor.md#always)), and each task is its own commit. Conventional Commits, lowercase, with the why in the body when it isn't obvious: `feat: add the site title format helper`. Conductor stages files by explicit path, never `git add -A` or `git add .`. Every harness commit carries a trailer: `Task: <spec>/<task>` (e.g. `Task: 20261110-contact-form/T2`), `Tweak: <slug>`, `Setup: <slug>` for the commits of `/init-harness` and `/project-setup`, or `Cleanup: <slug>` for the code changes of `/cleanup`. A developer's own commit has none: it is flagged as an out-of-harness change and reviewed (§3, human gate 17). PRs merge with a merge commit (§12), so the branch's commits land on the default branch as they are, trailers included. A commit that only touches `.project/` has no trailer and isn't flagged: the `/pr` `.project/`-only commit and a pre-merge `status.md` refresh (§3). Before each commit Conductor runs `pnpm status`, so the regenerated `status.md` is in the commit (`/tweak` included). Commits happen only in `/build`, `/tweak`, `/cleanup`, `/pr`, `/init-harness` and `/project-setup`; the `write-code` skill carries no commit rules.
   - Bugs: reproduce first and put the failing test's real output in the report; then commit the test and the fix together (the Machine gate can't pass a red test, §6).
   - Out-of-scope problems are noted, never fixed in the task; refactors become separate tasks.
5. **End**: Conductor writes the handoff in the plan being built when a task completes, the developer is leaving or work is interrupted, and never commits an unfinished task. When the plan's tasks are done, Conductor asks once for the human animation check and, for layout or responsive changes, the five-width visual pass. They are listed in the plan's `## Handoff` and in the PR briefing as pending until done; a task is done without them. The developer runs `/pr` (Conductor can't: §8), which writes the briefing, then deletes the plan's spec and plan and regenerates `status.md` in one `.project/`-only commit (§3), and reminds the developer of the pre-merge step (§3). The briefing, in summary: Why (the spec and the tasks it delivers; for a tweak's own PR, which has no plan, the tweak's record: what changed and why), What changed, Scope (including what was deliberately left out), Trade-offs, Blast radius, Decisions recorded, Verification (each acceptance criterion with how it was verified, with real command output; the human checks still pending). No push, never merge: humans do that.

**One PR is one plan**: an approved plan, kept small, delivered as one PR in which each task is its own commit. It contains only that plan's changes; fixes, refactors or formatting outside the plan's tasks become their own tasks. A `/tweak` goes into the open plan's PR when it belongs to that work; otherwise it gets its own PR, with no plan. The description follows the briefing in step 5. If a task grows past one focused review, or the plan past one reviewable PR, it's split before it's built, not after. `/spec-plan` and `/pr` (§8) link here.

**In short:** specify, get approval, build task by task with gates, and end only with the handoff written and a PR for humans.

## 5. Decisions & confidence gate

ADR frontmatter, followed by four short sections (Context, Decision, Alternatives, Consequences):

```
---
id: 20261112-form-provider  # YYYYMMDD-slug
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
covers: <sha> <sha>      # optional: short shas of out-of-harness commits this record accepts
date: YYYY-MM-DD
---
```

Keep the frontmatter flat: `status.md`'s script reads it with a simple parser (§3).

- Conductor challenges answers as described in [conductor.md](../plugin/conductor.md#pushback).
- Confidence applies to answers, and to proposals a human accepted, on questions a human was asked. Human-gate items ([conductor.md](../plugin/conductor.md#human-gates)) are always asked, never assumed; Conductor decides alone only code architecture ([§2](#2-roles--authority)).
- Only well-supported answers are high confidence: a human source who states it without hedging, with the reasoning or a reference recorded (`basis-ref`, or the ADR's Context). A human's own sure reasoning can be high (`basis: reasoning` with a human proposer). A Conductor counter-proposal accepted by a human is recorded as low, however solid. An answer a human gave unsure is low. Everything else is low. Conductor asks "how sure, based on what" once; if the answer is still hedged, it records low and stops asking.
- A non-critical decision answered unsure, or a Conductor proposal a human accepted, proceeds as an open assumption.
- `proposed` means no human has confirmed the decision yet (`by` is empty). A critical decision below high confidence is created as `blocked`, not `proposed`.
- Accepted records are not edited. To change a decision, delete the old file and add the new record in the same commit. The new record's Context starts with `Replaces 20261112-form-provider.` Git keeps the old record (`git log --diff-filter=D -- <path>`). There is no `superseded` status.
- Critical by default: software architecture (endpoints, data structures, content model, integrations), writes to production data, public URLs and SEO, tracking and privacy, paid services and new vendors, removing features, overriding a Critical security finding.

| | High confidence | Low confidence |
|---|---|---|
| Not critical | Proceed | Proceeds, never blocked; listed in `status.md` as open assumption |
| Critical | Proceeds without lead developer approval, except production writes (always lead developer approval) and overriding a Critical security finding (tech lead only) | `blocked`: Conductor informs the lead developer |

A `blocked` decision:

- Only the lead developer (or the tech lead) unblocks it: by approving it or accepting the risk (recorded), or by giving a well-supported answer, which makes it high. A developer accepting the risk is not enough. Unblocked, it is recorded as `accepted` and `approved-by` and `approved-on` are filled.
- "Informs" means an entry in `.project/questions.md` addressed to the lead developer; `status.md` lists the record under Blocked.
- It stops only the work that depends on that decision, not the session.
- Reversibility does not change the gate; the `reversible` field only informs the lead developer.

**In short:** doubt is always visible, and a critical decision below high confidence stays blocked until the lead developer or tech lead decides.

## 6. Gates

| Gate | Rule |
|---|---|
| Ready | No work without an approved spec with acceptance criteria |
| Machine | Conductor runs it before each task's commit; see below |
| Review | Reviewer is never the author. Conductor runs the built-ins `/code-review` (always with an explicit level: without one it reuses the last level the developer typed) and `/security-review` ([commands](https://code.claude.com/docs/en/commands)); the `reviewer` worker only reports, and does the simplification review (Reviewer checklist, §7). `/security-review` (when touching server routes, forms, auth, env) needs an `origin` remote and reviews the whole branch against the default branch. Findings reach the developer only if reproduced with a command. The reviewer gets the artifact, not the author's claim, max 3 cycles. Tiny diffs (at most 2 files, under 50 lines, no config, auth or data) skip the review fan-out |
| Human | Conductor stops, asks, records a decision; the list is in [conductor.md](../plugin/conductor.md#human-gates) |

**Machine gate** (no task is committed before it passes; focused tests in the loop, full suite at the end). Conductor runs it, except the smoke check, and puts the real command output in its report:

- Lint, typecheck, tests: the project's `lint`, `typecheck` and `test` package.json scripts (`lint:fix` is the one agents run while editing). With no `test` script, the test step is skipped and `status.md` lists it under Checks; it doesn't fail.
- Weakening guard (diff scan): new `eslint-disable`, `@ts-ignore` or `@ts-expect-error`, `.skip` or `.only`, loosened lint or TS config, deleted tests, edits to approved specs or decisions all route to the human gate, except the edits and deletions the rules call for: ticking task checkboxes, editing `## Handoff`, deleting the spec and plan in `/pr` (§3), replacing a decision record (§5), unblocking a blocked decision (filling `approved-by`, `approved-on` and `status: accepted`, §5), and setting or clearing `waiting-on:` and `branch:` frontmatter. Edits to approved task text still route.
- `.project/` consistency: every task ticked in an earlier commit has a commit with its `Task:` trailer. The current task's tick, handoff and `status.md` go in its own commit, so it isn't checked yet.
- Real-page smoke check: the `tester` opens the pages the task touched, checks for no console or network errors and runs the task's interactions through Chrome DevTools MCP (`list_console_messages`, `list_network_requests`, §12) and reports; Conductor reads the report. The developer runs the dev server: `/build` checks at its start that it is reachable and asks the developer to start it if not; workers never start or stop servers. Green lint, types and tests alone are a stand-in, not proof.

The human gate list and who can overrule Conductor on a gate are in [conductor.md](../plugin/conductor.md#human-gates). Confidence rules for decisions: [§5](#5-decisions--confidence-gate).

**In short:** machines check what can be checked; anything involving judgment, money, data or intent goes to a human.

## 7. Workers & briefs

| Worker | Model | Job |
|---|---|---|
| `implementer` | Sonnet | Executes one task brief |
| `tester` | Sonnet | Writes tests as documentation; runs the real-page smoke check and the interaction checks (Chrome DevTools MCP, §6) and reports |
| `reviewer` | Sonnet | Reports on work it did not author; edits nothing (Review gate, §6) |
| `scout` | Haiku | Read-only exploration |
| `chore` | Haiku | Trivial edits from a one-line brief; mechanical `.project/` upkeep; the file writes of `/init-harness` (§8) |

Keep the set small. Plugin workers are named `web-harness:<agent>`, e.g. `web-harness:implementer` ([components](https://code.claude.com/docs/en/plugins/components)). Workers set `effort: high` in their agent frontmatter; without it, a worker takes the session's effort level only when it runs on the session's model ([sub-agents](https://code.claude.com/docs/en/sub-agents)). Coding workers preload the `write-code` skill through the `skills:` frontmatter.

Workers set no `tools:` allowlist: they inherit the session's tools and restrict them with `disallowedTools` only. An allowlist needs upkeep for every new tool or MCP server and silently breaks workers. Every worker disallows `Agent`, because subagents can spawn subagents ([sub-agents](https://code.claude.com/docs/en/sub-agents)). The workers-only edit hook (§9) depends on this.

| Worker | `disallowedTools` |
|---|---|
| `implementer`, `tester`, `chore` | `Agent` |
| `reviewer`, `scout` | `Agent`, `Edit`, `Write`, `NotebookEdit` |

Brief format, one per worker:

1. Goal
2. Files it may write
3. Files it must not touch
4. Acceptance
5. Verify command
6. Evidence to return: diff summary and command output

Conductor reads the diff and the worker's report. Claims are checked against the diff; concerns and opinions the worker raises are weighed. Two failed attempts on the same problem: stop and replan with the developer.

**Reviewer checklist** (the simplification review of the Review gate, §6; it replaces the built-in `/simplify`, which applies fixes and would hit the workers-only edit hook). Code may be Vue, TS or SCSS.

1. **Scope**: only the task's diff and what it touches. Never edit. Findings go to Conductor; the implementer applies them.
2. **Patterns**, with the signal and the remedy to name:

| Signal | Remedy |
|---|---|
| Control flow (conditionals, loops) nested 3 or more levels deep | Guard clauses |
| A long function doing several things | Split by responsibility |
| Nested ternaries | `if`/`else` or a lookup object |
| A boolean flag parameter | Two functions, or an options type |
| The same condition written in several places | One named predicate |
| A few duplicated lines, or a near-copy of an existing helper | Reuse the existing helper |
| Code the change left unused | Delete it |
| A wrapper with one caller that adds nothing | Inline it |
| A validator, option or abstraction nobody uses yet | Remove it |
| A vague or abbreviated name | Rename it |
| Feature-specific logic inside a shared module | Move it to the feature |
| A silent fallback hiding an unclear invariant | State the invariant, fail when it breaks |

3. **Reader-load test**: can a reader find where a value comes from quickly? Count the layers and the hidden state they must follow; fewer is better. Ask: does this change reduce complexity, or only move it?
4. **Guardrails**: don't flag a helper that names a concept. Don't merge unrelated logic to save lines. Understand why code exists before calling it dead. Prefer removing code to adding new code.
5. **Comments**: judged by [write-code, Comments](../plugin/skills/write-code/SKILL.md#comments). Flag a comment that narrates the code, and one a rename or reshape would make unnecessary. Keep license headers and comments that explain forced external behaviour. A new `eslint-disable`, `@ts-ignore` or `@ts-expect-error` is always flagged: it is also a weakening signal for the Machine gate (§6).
6. **Reporting**: each finding gives `file:line`, severity (Critical, Should fix, Nit), the problem, how to check it, and the named remedy. Check it against its callers, guards and tests before reporting. Lead with the few that matter. Zero findings is a valid result; don't invent one. List pre-existing issues apart from the ones this change introduced: they become separate tasks, never part of this one.

**In short:** few workers, each with a tight brief and required evidence, and Conductor checks the report against the diff.

## 8. Skills

Plugin `web-harness`. Plugin skills are invoked as `/web-harness:<skill>`; a bare name works only when no other command uses it ([skills](https://code.claude.com/docs/en/skills#how-a-skill-gets-its-command-name)). Every `SKILL.md` sets `name:`, the bare command name is documented only with it. The planning skill is `/spec-plan` because `/plan` is a built-in (plan mode, [commands](https://code.claude.com/docs/en/commands)). This file and the README use the short names.

| Skill | Purpose | Source |
|---|---|---|
| `/explain` | Interrogate any part of the repo | Own |
| `/kickoff` | Interview to `brief.md`, including quality priorities | Own |
| `/spec` | Interview to spec (Ready gate). Proposes the branch name; once agreed (or when the current branch is wrong for the work), switches to it, creating it if needed, before writing anything, and records it as `branch:` ([§4](#4-session-lifecycle)) | Own, ideas from Addy |
| `/init-harness` | Copy the fixed project files into the project (`CLAUDE.md`, `.claude/settings.json`, `.project/` skeleton and config, CI workflow), copy the status script to `.project/scripts/status.mjs` and add the `status` package.json script (§3; re-running updates the script), and set up the project's ESLint config (Lint config, below). Most of these files sit outside `.project/`, which the workers-only edit hook (§9) denies the main session, so Conductor delegates the writes to the `chore` worker. It ends by telling the developer to restart Claude Code (`model`, `effortLevel` and `env` are read at session start, and Conductor is injected at session start), then run `/kickoff`. Its description also warns that writing `.claude/settings.json` prompts (protected path). Its commit carries a `Setup: <slug>` trailer (§4) | Own |
| `write-code` | Web style guide; not user-invocable, preloaded into coding workers; `SKILL.md` holds the rules for any code and points to topic files (Vue, SCSS, GSAP, accessibility) read on demand through `${CLAUDE_SKILL_DIR}` links ([substitutions](https://code.claude.com/docs/en/skills#available-string-substitutions)); topic files name their siblings by file name only; it doesn't restate what the linter enforces; project differences go in the project's `CLAUDE.md` (§3) | Own; tech lead approves |
| `/write-adr` | Writes decision records in `.project/decisions/YYYYMMDD-slug.md` and owns the record format: the frontmatter fields and the four sections ([§5](#5-decisions--confidence-gate)). Conductor uses it for every decision | Own, ADR template from Addy |
| `/spec-plan` | Spec to vertical-slice tasks, each small enough for one focused review; the plan is kept small too: one PR is one plan, each task its own commit ([§4](#4-session-lifecycle)). Copies the spec's `branch:` into the plan, checks that the current branch matches it and stops if not | Own, ideas from Addy |
| `/build` | Runs the plan task by task with workers ([§4](#4-session-lifecycle)). At its start it checks that the dev server is reachable (Machine gate, [§6](#6-gates)) and that the current branch matches the plan's `branch:`, and stops if not | Own, ideas from Addy and pstack |
| `/tweak` | Small changes and tweaks. First analyzes the blast radius of the change and judges whether it needs a spec (examples below). If it does, it says why and starts `/spec`. Otherwise it delegates to a worker and still runs the Machine and Review gates and records the change. It skips only the spec, because the change doesn't need one. It runs `pnpm status` before its commit (§3). When the developer states the exact change, that statement is the decision: it is recorded, not re-gated. The five-width visual pass applies to layout or responsive changes only. Outside a plan, it proposes a branch name and switches to the agreed branch itself, as `/spec` does. Which PR it goes in: [§4](#4-session-lifecycle) | Own |
| `source-driven-development` | Detect versions, read official docs, cite, mark unverified. It holds the official doc URLs the agents fetch, so they don't go in `docs/links.md`: Nuxt https://nuxt.com/docs, Vue https://vuejs.org/guide, Sanity https://www.sanity.io/docs, DatoCMS https://www.datocms.com/docs, GSAP https://gsap.com/docs (all checked to load) | Addy (MIT), adapted to Nuxt, Sanity, Dato |
| `/correct` | Repeated mistake enforced at the highest level (architecture, types, lint and tests, docs last); rule-to-enforcement table in project `CLAUDE.md` | pstack `correct` (MIT), adapted |
| `/pr` | PR briefing; runs `/cleanup` first; one PR is one plan ([§4](#4-session-lifecycle)). Then deletes the plan's spec and plan and regenerates `status.md` in one `.project/`-only commit ([§3](#3-project-knowledge)). Reminds the developer of the pre-merge step ([§3](#3-project-knowledge)). For a tweak's own PR the briefing covers the tweak's record ([§4](#4-session-lifecycle)) | Ideas from pstack |
| `/cleanup` | Finds orphan pages, unused locale keys, and dependencies and types left over after a library is replaced. Proposes changes; each needs human approval before it is applied. Applied code changes run the Machine gate (§6) and are committed with a `Cleanup: <slug>` trailer (§4). Runs on command and before every PR. A weekly dry run (report only, no changes) also checks public form endpoints for abuse protection (rate limit or honeypot) and recorded consent. How it is scheduled: [§15](#15-open-items) | Own |
| `/project-setup` | Runs right after `/kickoff`: asks the developer the project's choices, adapts and cleans the code (CMS, i18n, ...). After that the choices are settled. Its commit carries a `Setup: <slug>` trailer (§4) | Own |
| `/launch-check` | Go-live checklist, reported to the developer: redirects, SEO defaults, prod env and dataset, error pages, project perf targets, developer visual pass at 5 resolutions, and the checks listed below | Adapted from Addy (MIT) |

- `/build`, `/tweak`, `/init-harness` and `/pr` set `disable-model-invocation: true`, so Claude and the workers can't start them through the Skill tool; only the developer runs them. Conductor's instructions say so ([conductor.md](../plugin/conductor.md#where-rules-live)), because these skills' descriptions aren't in its context.
- `/tweak` needs no spec: a color, spacing or font size changed to a stated token or value; a typo or copy the developer dictates; a variable or file renamed without a behaviour change; small refactor that changes no functionality; an icon or image asset swapped; a breakpoint value adjusted; a bug fix whose expected behaviour the developer states, reproduced first ([§4](#4-session-lifecycle)).
- `/tweak` needs a spec: a new component, page or route; a change to what data is fetched or shown; a new user interaction or state; anything touching forms, tracking, personal data, SEO or URLs, dependencies or the CMS schema; a visual change without a stated value ("make it look better").
- No CMS skills: the CMS (Sanity or Dato) does not change during a project, so `/project-setup` settles it at project start.
- Built-ins used instead of custom skills: `/code-review` (report-only, never with `--fix`) and `/security-review`.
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

- Equality `eqeqeq: ['error', 'always']`; utils as arrow consts `func-style: ['error', 'expression']`; magic numbers `no-magic-numbers` (set `ignore`, `ignoreArrayIndexes`, `enforceConst`).
- No `vue/no-restricted-block` for `style`: a component may have one `<style>` block that binds CSS variables with `v-bind()` (write-code, SCSS), so the block can't be banned.
- Import order: `import-x/order` (eslint-plugin-import-x) with `groups`, `pathGroups` for the aliases and `warnOnUnassignedImports: 'top'` (side-effect imports such as SCSS must come before every assigned import). These warnings are not auto-fixable ([order docs](https://github.com/un-ts/eslint-plugin-import-x/blob/master/docs/rules/order.md)).
- JSDoc: `jsdoc/require-jsdoc` with `publicOnly: true` and `require: { ArrowFunctionExpression: true, FunctionDeclaration: true }`; `jsdoc/require-param` and `jsdoc/require-returns` for the tags.
- Only with type-aware linting: `@typescript-eslint/prefer-nullish-coalescing`, and `@typescript-eslint/naming-convention` with `types` for UPPER_SNAKE constants.
- Object literals: an object with two or more properties puts each property on its own line, including objects passed as arguments; an object with one property may stay inline. `@stylistic/object-curly-newline` with `{ minProperties: 2, multiline: true }` ([docs](https://eslint.style/rules/object-curly-newline)) requires line breaks after `{` and before `}` from 2 properties, and when the object already spans lines; `@stylistic/object-property-newline` with its default options ([docs](https://eslint.style/rules/object-property-newline)) keeps every property on its own line (`allowAllPropertiesOnSameLine` stays `false`). Both apply to every object literal.
- Self-closing tags: `vue/html-self-closing` with `html: { void: 'always' }` so void elements are written with a final slash (`<img />`, `<input />`, `<br />`). The rule's default for `html.void` is `"never"`, so the option is required; the rule is partly auto-fixable ([docs](https://eslint.vuejs.org/rules/html-self-closing)).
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

Hooks are zero-dependency Node `.mjs` scripts: the team uses Windows, WSL and Mac with no central management, and Node is already required. They are registered in `plugin/hooks/hooks.json` in exec form, each with an explicit `timeout` in seconds (the default for a command hook is 600). `x.mjs` stands for each script:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node",
            "args": ["${CLAUDE_PLUGIN_ROOT}/scripts/x.mjs"],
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
            "args": ["${CLAUDE_PLUGIN_ROOT}/scripts/x.mjs"],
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
- Conductor's instructions ([conductor.md](../plugin/conductor.md)) are injected by the SessionStart hook. A hook is used because a plugin's `CLAUDE.md` isn't loaded ([components](https://code.claude.com/docs/en/plugins/components#skills)), and running the main thread as a plugin agent (the `agent` key in the plugin's `settings.json`) replaces Claude Code's default system prompt ([sub-agents](https://code.claude.com/docs/en/sub-agents)).
- Context injected by SessionStart is capped at 10,000 characters ([context window](https://code.claude.com/docs/en/context-window#what-survives-compaction), [hooks](https://code.claude.com/docs/en/hooks)). The hook re-runs on startup, resume, clear, compact and fork, so `conductor.md` stays well under the cap (at most 8,500 characters, measured with LF line endings). Past the cap Claude Code saves the text to a file and shows only a preview of its first 2,000 characters, so a truncated Conductor would run silently. The hook therefore measures `conductor.md`. When it is over the cap, the hook exits 0 and injects only a short message: "The harness failed to load: tell the developer and do no project work". It doesn't exit 2: that shows the developer a notice, but the session proceeds with no Conductor ([hooks](https://code.claude.com/docs/en/hooks)).
- When the repo has no `.project/` yet, the hook injects only "Harness not initialised: run /web-harness:init-harness". The PreToolUse hooks other than the shell guard do nothing there.
- Plans on other branches: at session start the hook runs `git for-each-ref refs/heads`, then `git ls-tree -r --name-only <branch> -- .project/specs` on each, and injects one line naming every branch whose tree holds a `.project/specs/*/plan.md`, with its plan. It is not written to `status.md`, which stays deterministic. Only local branches count: a teammate's branch appears once it is fetched and checked out.
- Hooks fail closed. Every PreToolUse hook entry sets `"onFailure": "block"` (Claude Code v2.1.295 or later), and each script exits 2 on any internal error. Without it a hook that crashes lets the tool call run ([hooks](https://code.claude.com/docs/en/hooks)).
- Hooks find the project root with `git rev-parse --show-toplevel`, run in the `cwd` of the hook input. `CLAUDE_PROJECT_DIR` points at the original folder, not at a worktree, so it isn't used. The `.project/` paths come from this root.

| Event | Hook | Enforces |
|---|---|---|
| SessionStart | Session start | Injects Conductor's instructions and the git email (stdout or `additionalContext`); runs `.project/scripts/status.mjs`, which writes `status.md` (nothing from it is injected); injects one line naming the local branches that hold a plan (below). When `conductor.md` is over the cap, or the repo has no `.project/`, injects only a short message instead (above) |
| PreToolUse, matcher `Bash\|PowerShell` | Protected CMS write | Blocks CMS write commands unless they explicitly name a non-protected dataset or environment. Both tools are matched because Windows has a PowerShell tool |
| PreToolUse, matcher `Bash\|PowerShell` | Shell guard | Denies reading any `.env*` file except `.env.example` through the shell (`cat .env`, `Get-Content .env`, and the like) and any `git push` variant (`git -C . push`, `git -c x=y push`, ...). Permission deny rules alone are easy to get around (§10) |
| PreToolUse, matcher `Edit\|Write\|NotebookEdit` | Workers-only edits | Inside the project folder, the main session may write only under `.project/`; the allowlisted workers (`implementer`, `tester`, `chore`, bare or `web-harness:`-prefixed) may write anywhere in the project. Depends on every worker disallowing `Agent` (§7) |

**Protected production writes**: two layers plus lead developer approval for any agent write to production:

1. The PreToolUse hook (below).
2. Conductor's instructions forbid writes and mutations on a protected dataset or environment, an unknown or implicit one included ([conductor.md](../plugin/conductor.md#always)).

No token-scoping layer is required: scoping a Sanity token to one dataset needs a custom role, an Enterprise feature ([roles](https://www.sanity.io/docs/user-guides/roles), [custom role with the Access API](https://www.sanity.io/docs/content-lake/build-a-custom-role-with-the-access-api)). A lead developer may still choose one Sanity project per environment, or a Dato role limited to sandbox environments ([DatoCMS roles](https://www.datocms.com/docs/general-concepts/roles-and-permission-system)), on a project where it is worth it. Not breaking production is part of the developer's job; Conductor helps. `protectedDatasets` in `.project/config.json` ([§3](#3-project-knowledge)) names what is protected.

Commands the hook recognises, with `npx`, `pnpm exec` or `pnpm dlx` prefixes:

| Target | Write commands | Dataset or environment |
|---|---|---|
| Sanity CLI | `datasets create\|delete\|import\|copy\|alias ...\|visibility set`; `documents create\|delete`; `migrations run ... --no-dry-run`; `exec ... --with-user-token`; `api` with a non-GET method, `--input` or `data/mutate` | `-d/--dataset` or positional; otherwise the dataset of the CLI config, treated as protected |
| Dato CLI (`datocms`) | `migrations:run` with `--in-place` or `--allow-primary`; `environments:promote\|destroy\|rename\|fork`; `maintenance:on\|off`; `cma:call`; `cma:script` | Environments are positional arguments (`--source` and `--destination` on `migrations:run`); otherwise treated as protected |

Sources: Sanity [datasets](https://www.sanity.io/docs/cli-reference/dataset), [documents](https://www.sanity.io/docs/cli-reference/documents), [migrations](https://www.sanity.io/docs/cli-reference/cli-migration), [exec](https://www.sanity.io/docs/cli-reference/exec), [api](https://www.sanity.io/docs/cli-reference/cli-api); DatoCMS [environment, migration and maintenance commands](https://www.datocms.com/docs/cli/environment-migration-and-maintenance-commands), [cma commands](https://www.datocms.com/docs/cli/cli-commands-for-ai-coding-agents).

Known gaps, stated honestly: `pnpm run <script>` wrappers, Node scripts using JS clients, and MCP tools (the DevTools MCP `evaluate_script` runs JavaScript in a page, for one) are not caught by the hook. The developer, not a token, is the last protection for production.

Workers-only edit hook: tested, the PreToolUse input carries `agent_id` (and `agent_type`) only when a subagent makes the call; main-session calls have neither. The hook allows Edit, Write and NotebookEdit anywhere in the project folder only when `agent_id` is present and `agent_type` matches `^(web-harness:)?(implementer|tester|chore)$`; otherwise it denies them for paths inside the project folder but not under `.project/`. Both forms are accepted because the docs give the plugin-scoped form for SubagentStart but don't say what PreToolUse carries ([hooks](https://code.claude.com/docs/en/hooks)); `agent_id` still keeps the main session out. Test 5 in §15 settles it. The project folder is the root from `git rev-parse --show-toplevel` run in the input's `cwd`, not `CLAUDE_PROJECT_DIR`, which points at the original folder and not at a worktree (workers may run in one). Windows backslashes in both paths are normalized to `/` before comparing. Paths outside the project, such as Claude Code's own files (memory, plans), are not blocked. Both are checked: `agent_type` alone isn't enough, because it is also set on the main session when it runs with `--agent` ([hooks](https://code.claude.com/docs/en/hooks)). Prerequisite: every worker disallows `Agent` through `disallowedTools` (§7). Known gap: file writes through Bash or PowerShell (e.g. `sed -i`, redirects) are not caught.

Shell guard: it splits the command into segments (`;`, `&&`, `||`, `|`, newlines) and checks each. A segment whose command is `git` is checked by skipping git's global options (`-C <path>`, `-c <k=v>`, `--git-dir`, `--no-pager`, ...) and testing whether the subcommand is `push`. A segment that reads a path named `.env` or `.env.*`, other than `.env.example` (as a command argument, a redirect source or a PowerShell `Get-Content`/`gc`/`type`) is denied. Known gaps: git aliases (`git config alias.p push`), scripts that read the file, and commands built from variables are not caught. The `Read` tool is covered by the permission deny rule (§10).

**In short:** Node hooks cover start, production writes, workers-only edits and the shell guard, fail closed, and run anywhere Node does; the known gaps are listed.

## 10. Settings & permissions

Copied into the project by `/init-harness` (plugin limits: §11).

| Setting | Value |
|---|---|
| `model` | `"opus"` (Conductor) |
| `effortLevel` | `"medium"` (Conductor) |
| Permission mode | `acceptEdits` |
| `env` | `{ "CLAUDE_CODE_FORK_SUBAGENT": "0" }`: forks off |
| Allow | pnpm scripts (including `pnpm status`), read-only git, `git add`, `git commit`, `git switch` (create and switch); the smoke-check, interaction and visual-check tools of the `chrome-devtools` MCP server: `mcp__chrome-devtools__new_page`, `mcp__chrome-devtools__navigate_page`, `mcp__chrome-devtools__wait_for`, `mcp__chrome-devtools__list_console_messages`, `mcp__chrome-devtools__list_network_requests`, `mcp__chrome-devtools__click`, `mcp__chrome-devtools__fill`, `mcp__chrome-devtools__hover`, `mcp__chrome-devtools__press_key`, `mcp__chrome-devtools__take_snapshot`, `mcp__chrome-devtools__take_screenshot`, `mcp__chrome-devtools__evaluate_script`, `mcp__chrome-devtools__resize_page`, `mcp__chrome-devtools__fill_form`, `mcp__chrome-devtools__get_console_message`, `mcp__chrome-devtools__get_network_request`, `mcp__chrome-devtools__handle_dialog`, `mcp__chrome-devtools__list_pages`, `mcp__chrome-devtools__select_page`, `mcp__chrome-devtools__close_page`, `mcp__chrome-devtools__emulate` ([tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)) |
| Deny | `git push`, and reading the env files: `Read(.env*)` followed by `Read(!.env.example)` in the same deny list. A deny pattern that starts with `!` is a gitignore negation: it carves the paths it matches out of the rules listed before it, so `.env.example` stays readable ([permissions](https://code.claude.com/docs/en/permissions)). Deny rules are easy to get around, so the shell guard hook enforces both through Bash and PowerShell (§9) |
| Sandbox | Optional: not supported on native Windows (WSL2, macOS and Linux only) |
| Org managed settings | The tech lead is admin. Used to force-enable the plugin and enforce shared rules so cloud sessions get them too (exact capabilities: [§15](#15-open-items)) |

- Every allow and deny rule for a shell command is written twice, as `Bash(...)` and `PowerShell(...)`: a `Bash` rule doesn't restrict the PowerShell tool, which has its own permission rules. The deny side needs explicit pairs (`Bash(git push *)` and `PowerShell(git push *)`) because denying Bash, even with a scoped rule like `Bash(git push *)`, also turns the PowerShell tool off for the session, and a scoped `PowerShell` rule keeps it on ([tools reference](https://code.claude.com/docs/en/tools-reference#bash-deny-rules-also-turn-off-the-powershell-tool)). On WSL, Linux and macOS the PowerShell tool is opt-in.
- Permission modes are `default`, `acceptEdits`, `plan`, `auto`, `dontAsk`, `bypassPermissions`. `auto` and `bypassPermissions` set in the project's `.claude/settings.json` don't take effect; developers may opt into `auto` in their own `~/.claude/settings.json` ([permission modes](https://code.claude.com/docs/en/permission-modes)).
- Forks are off: a fork receives its parent's exact tool pool, so a fork of Conductor could edit code. With fork mode off, Claude can also wait for a worker's result ([sub-agents](https://code.claude.com/docs/en/sub-agents)).
- Agent frontmatter supports `model`, `effort`, `tools`, `disallowedTools`, `permissionMode`, `skills`, `isolation: worktree`, `hooks`, `memory`. Plugin-shipped agents ignore `permissionMode`, `hooks` and `mcpServers` ([sub-agents](https://code.claude.com/docs/en/sub-agents#supported-frontmatter-fields), [plugin agents](https://code.claude.com/docs/en/plugins/components#frontmatter-fields-in-plugin-agents)).

**In short:** safe defaults (edits allowed, push and secrets blocked), with `auto` left to each developer.

## 11. Distribution

Marketplace `cortvi`, plugin `web-harness`, installed as `web-harness@cortvi`, hosted at `github.com/cortvi/web-agentic-harness`.

Repo layout:

- `.claude-plugin/marketplace.json`: marketplace `cortvi`, plugin source `./plugin`.
- `plugin/.claude-plugin/plugin.json`: `name: web-harness`.
- `plugin/`: `conductor.md`, `skills/`, `agents/`, `hooks/`, `scripts/`. `skills/init-harness/files/` holds the files `/init-harness` copies. Only this folder is loaded by Claude Code.
- Repo root: `README.md`, `docs/` (philosophy and links, for humans) and `notes/` (sources and this build spec).

Install:

- Per developer: `claude plugin marketplace add cortvi/web-agentic-harness`, then `claude plugin install web-harness@cortvi --scope project`; restart Claude Code in the first session so the SessionStart hook runs (its sources are startup, resume, clear, compact and fork, [hooks](https://code.claude.com/docs/en/hooks#sessionstart)). Enabling a plugin in repo settings doesn't install it ([org](https://code.claude.com/docs/en/plugins/org)).
- Project files: the project's `.claude/settings.json`, which sets `extraKnownMarketplaces` and `enabledPlugins` and applies after the workspace trust dialog, comes from `/web-harness:init-harness`. That skill is in the plugin, so the plugin has to be installed first (above): the install can't depend on those settings.
- A plugin may ship skills, agents, hooks, MCP and `bin/`.
- A plugin cannot ship permissions, model or effort settings; its `CLAUDE.md` is not loaded. Hence the project files are copied into the project by `/init-harness`, and Conductor's instructions are injected by a hook (§9).
- Cloud sessions do not load plugins declared in repo settings ([cloud environments](https://code.claude.com/docs/en/cloud-environments#what-carries-over-from-your-setup)). In an Anthropic-hosted environment only server-managed settings reach them ([org plugin policy](https://code.claude.com/docs/en/plugins/org#when-each-surface-applies-the-plugin-keys)), hence managed settings (§10).

Updates:

- No `version` in `plugin.json` or in the marketplace entry, so every commit is a new version. With a `version` set, users stay on their cached copy until it changes ([release a new version](https://code.claude.com/docs/en/plugins/host-marketplace#release-a-new-version), [how Claude Code computes the version](https://code.claude.com/docs/en/plugins/loading#how-claude-code-computes-the-version)).
- Auto-update is off by default for third-party marketplaces. The project `.claude/settings.json` turns it on with `autoUpdate` on the `cortvi` entry of `extraKnownMarketplaces` ([settings reference](https://code.claude.com/docs/en/settings-reference#extraknownmarketplaces)):

```json
"extraKnownMarketplaces": {
  "cortvi": {
    "source": { "source": "github", "repo": "cortvi/web-agentic-harness" },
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
| Chrome DevTools MCP | Real-page smoke check, plus interaction checks by the `tester` worker (click, fill, fill form, hover, press key, dialogs, snapshot, screenshot, page script, resize and emulate, pages, single console message and network request). Installed per developer under the server name `chrome-devtools` (the allow list in §10 depends on it), run with `--no-usage-statistics --no-performance-crux`. The install command is in the [README](../README.md#install), adapted from the [client configurations](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/client-configurations.md) page. Claude in Chrome isn't supported in WSL ([docs](https://code.claude.com/docs/en/chrome)) |
| GitHub | A CI workflow (GitHub Action) runs lint, typecheck and build with placeholder env values. No Action touches `status.md` (§3). Per project repo setting: the merge method is "Create a merge commit", so the branch's commits, `Task:`, `Tweak:`, `Setup:` and `Cleanup:` trailers included, land on the default branch as they are (§4) |
| CMS | Sanity or DatoCMS, decided at project start; no CMS skills |
| Slack | Conductor messages people (the developer, the lead developer) through a Slack connector (MCP), see [§14](#14-not-included-yet). No work starts from Slack |
| Linear | A Linear MCP server and a trigger to start work, see [§14](#14-not-included-yet) |

**In short:** DevTools MCP and GitHub (CI, merge commit setting) are used; Slack and Linear are in the [not-included list](#14-not-included-yet).

## 13. Testing

- Vitest with `@nuxt/test-utils` for logic: composables, query builders, utils, server routes. Components only if they hold logic. Coverage numbers are not a goal.
- How tests are written: [write-code, Tests](../plugin/skills/write-code/SKILL.md#tests).
- Visual and animation testing is not automated: once the plan's tasks are done, the developer checks animation and, for layout or responsive changes only, does a visual pass at 375, 1200, 1440, 1920 and 3840 px (§4, [conductor.md](../plugin/conductor.md#always)).

## 14. Not included yet

- Slack connector: Conductor messaging people.
- Linear: MCP and a trigger to start work.
- Playwright.
- Automated visual and animation testing.
- A Stop hook that enforces the Machine gate and the build loop, if testing shows Conductor ending builds early.
- Accessibility-check skill, to design later. Possible reference: https://github.com/stark-contrast/stark-ai-plugin.

## 15. Open items

- Org managed settings: exact capabilities on Claude Code for Team.
- How the PreToolUse hook resolves an implicit dataset: read `sanity.cli.ts` or env, or always treat as protected (treated as protected for now).
- How the PreToolUse hook reads the target environment of Dato commands: the CLI docs show environments as positional arguments and no `-e/--environment` flag.
- Whether the PreToolUse hook also recognises direct HTTP writes to the CMS APIs (`curl`, `fetch`).
- How the weekly `/cleanup` dry run is scheduled. Candidates: a Claude Code routine, a desktop scheduled task. Cloud sessions don't load plugins declared in repo settings ([§11](#11-distribution)).

**Tests to run** (the tech lead runs them; record each result here and move it into the part it settles):

1. Topic files in workers: is `${CLAUDE_SKILL_DIR}` in the `write-code` topic links substituted when the skill is preloaded into a worker via `skills:`, and can the worker open those files? Not documented ([preload skills into subagents](https://code.claude.com/docs/en/sub-agents#preload-skills-into-subagents)). Also: how a plugin skill's name resolves in a worker's `skills:` (`write-code` or `web-harness:write-code`).
2. SessionStart injection: is `conductor.md` passed in full? When it is over the cap, does Claude get the short failure message and do no project work (§9)? Same for the "Harness not initialised" message when `.project/` is missing. Also: does `/reload-plugins` fire SessionStart?
3. `/code-review` and `/security-review` on real PRs: what they catch, how they fit the Review gate, and that `/code-review` without `--fix` never edits.
4. Does Haiku accept `effort: high` in an agent's frontmatter (§7)?
5. Workers-only edit hook: log the real `agent_type` that a plugin worker's Edit or Write carries in PreToolUse, then tighten the regex (§9).

Done: the workers-only edit hook can tell Conductor from a worker; PreToolUse input carries `agent_id` only for subagent calls (§9).
