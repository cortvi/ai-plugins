# Stack fit check

It writes `.project/stack.md`, the plan the lead developer approves. Nothing is applied until it is approved (step 6).

If `.project/stack.md` already exists and isn't approved, read it instead and go to step 5.

1. Detect the stack. Read the repo: manifests and lockfiles of any language, framework and CMS configs, style, lint and format configs, test setup, CI workflows, Dockerfile and hosting config, `.env.example`, the README. An empty or new project has nothing to detect: the developer's answers are the stack.
2. Interview the developer in chat, all together, as a numbered list in the format of Conductor's Communication rules (each question in bold, with **Best guess** and **Why it matters** under it). Ask about the stack the project uses or will use: language and runtime, framework, package manager and monorepo tool, CMS or data backend, styling, tests, lint and format, CI, hosting and deployment, and anything else that shapes how code is written here. Read the approved `.project/brief.md` for what it implies: the languages it names mean i18n, who edits the content means a CMS or not. Give each question its best guess from step 1 and the brief (or "not found"). In the same message ask the two config answers:
   - `protectedDatasets`, only if the project keeps a CMS or data backend with protected environments: the datasets and environments that are protected (default by the one found: Sanity `["production"]`, Dato `["main"]`, both or unclear `["production", "main"]`; list the project's real ones).
   - `resolutions`, only if the project keeps a web UI: the widths in px of the human visual pass (default: the template's list).

   Follow up on what stays unclear. On a re-run, keep the answers already in `.project/stack.md` and ask only if the developer wants to change them.
3. Compare the answers with what each part of the harness copy, `.claude/skills/web-harness/`, assumes. Find the assumptions by reading the copy, not from memory: the output style, the agents, the skills and their topic files (`write-code` and the rest), the hooks and their scripts (`cms-guard` and the rest), and the files `/init-harness` deployed into the project (`CLAUDE.md`, `.claude/settings.json`, `.claude/launch.json`, `.project/config.json`) and `/kickoff` writes (under `${CLAUDE_SKILL_DIR}/files/`: the CI workflow and the lint configs). A part that names a technology, a command (`pnpm lint`), a tool or a file the project doesn't use is a mismatch, and so is every reference to one.
4. Write `.project/stack.md` from the answers and the comparison (The file, below). The harness becomes the project's harness, web or not. Each part gets one action:
   - Keep: it fits.
   - Prune: it doesn't apply. Remove the part and every reference to it (agent lines, index entries in the project's `CLAUDE.md`, `settings.json` rules, `launch.json` servers, CI placeholders, the briefs' Verify commands). E.g. the DatoCMS parts on a Sanity project; the Vue, SCSS and GSAP topics, the Stylelint step and the visual pass on a Python server.
   - Adapt: it applies differently. Rewrite it for the project, merging with what is there. E.g. the lint, typecheck and test commands in briefs and CI, the CI provider's workflow, the dev servers in `launch.json`, a code-rules topic for the project's language. Base new rules on the project's own configs and code, and have the developer decide the ones that are a matter of taste. The `settings.json` allow rules for the scripts in `## Expected scripts` are not an Adapt: the Scripts step of [apply.md](${CLAUDE_SKILL_DIR}/apply.md) adds them.

   A stack choice that is a critical decision gets an ADR, as Conductor's Project records say. An app-code change the choice needs (removing the unused CMS, setting up i18n) goes in the `## Consequences` of that ADR, not in `stack.md`.
5. Show `.project/stack.md` to the developer. They correct it, and each non-obvious change (a rule written for the language, a guard or a check removed) needs their explicit agreement. Repeat until the developer agrees.
6. Then follow [approval.md](${CLAUDE_SKILL_DIR}/approval.md): the lead developer approves the file. Continue with [apply.md](${CLAUDE_SKILL_DIR}/apply.md) only once it is approved; a developer who isn't the lead commits it unapproved and stops.

## The file

Write `.project/stack.md` in this shape (the values are examples):

```markdown
---
approved-by:
approved:
---

# Stack

## Stack

See the README for the rest of the stack.

- CMS: ADR `20261206-sanity-cms`
- Hosting: not decided yet

## Config

- `protectedDatasets`: `["production"]`
- `resolutions`: `[375, 1200, 1440]`

## Expected scripts

- `lint`
- `test`

## Harness remodel

Paths are in the harness's full copy; each update re-applies this list to a fresh copy.

- **`skills/write-code/scss.md`**: Prune
  - Assumes: SCSS and Stylelint
  - Change: remove the topic and its references
- **Kept as is**: the `reviewer` and `tester` agents
```

The sections, in this order:
- `## Stack`: starts with a pointer to the README, for the stack the README already describes, then lists only the answers it lacks: open items (hosting not decided) and the link to the ADR of each stack choice. With no README, or one that doesn't describe the stack, no pointer: one bullet per answer: framework, language, CMS, styling, tests, lint, CI, hosting.
- `## Config`: the answers for `protectedDatasets` and `resolutions`. Leave out a key the project has no use for.
- `## Expected scripts`: one bullet per `package.json` script name, in backticks. Default `lint`, `lint:fix`, `typecheck`, `test` and `test:e2e`, minus the ones that don't apply to the stack and plus the ones it needs. Empty means none. The status script checks `package.json` against this list once the file is approved.
- `## Harness remodel`: the line shown above, as is: the paths are in the plugin's full copy, not the project's remodeled one, so each update re-applies the same list to a fresh copy where the pruned files exist again. Then one nested bullet per part: the part in bold with its action, then `Assumes:` (what it assumes) and `Change:` (what changes; none for Keep). Parts that are Keep may share one `**Kept as is**` bullet.

The frontmatter is flat and empty when written, as in the brief. If everything fits, `## Harness remodel` is one `**Kept as is**` bullet; the file is approved as usual.
