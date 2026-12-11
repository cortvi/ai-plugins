# Stack fit check

It writes `.project/harness-fit.md`, the fit the lead developer approves. Nothing is applied until it is approved (step 6).

If `.project/harness-fit.md` already exists and isn't approved, read it instead and go to step 5.

1. Detect the stack. Read the repo: manifests and lockfiles of any language, framework and CMS configs, style, lint and format configs, test setup, CI workflows, Dockerfile and hosting config, `.env.example`, the README. An empty or new project has nothing to detect: the developer's answers are the stack.
2. Interview the developer in chat, all together, as a numbered list in the format of Conductor's Communication rules (each question in bold, with **Best guess** and **Why it matters** under it). Ask about the stack the project uses or will use: language and runtime, framework, package manager and monorepo tool, CMS or data backend, styling, tests, lint and format, CI, hosting and deployment, and anything else that shapes how code is written here. Read the approved `.project/brief.md` for what it implies: the languages it names mean i18n, who edits the content means a CMS or not. Give each question its best guess from step 1 and the brief (or "not found"). In the same message ask the config answers:
   - `protectedDatasets`, only if the project keeps a CMS or data backend with protected environments: the datasets and environments that are protected (default by the one found: Sanity `["production"]`, Dato `["main"]`, both or unclear `["production", "main"]`; list the project's real ones).
   - `resolutions`, only if the project keeps a web UI: the widths in px of the human visual pass (default: the template's list).
   - `expectedScripts`: the `package.json` scripts the project is expected to have (default `lint`, `lint:fix`, `typecheck`, `test` and `test:e2e`, minus the ones that don't apply to the stack and plus the ones it needs).

   Follow up on what stays unclear. On a re-run, keep the answers already in `.project/harness-fit.md` and ask only if the developer wants to change them.
3. Compare the answers with what each part of the harness copy, `.claude/skills/web-harness/`, assumes. Find the assumptions by reading the copy, not from memory: the output style, the agents, the skills and their topic files (`write-code` and the rest), the hooks and their scripts (`cms-guard` and the rest), and the files `/init-harness` deployed into the project (`CLAUDE.md`, `.claude/settings.json`, `.claude/launch.json`, `.project/config.json`) and `/kickoff` writes (under `${CLAUDE_SKILL_DIR}/files/`: the CI workflow and the lint configs). A part that names a technology, a command (`pnpm lint`), a tool or a file the project doesn't use is a mismatch, and so is every reference to one.
4. Write `.project/harness-fit.md` from the answers and the comparison (The file, below). The harness becomes the project's harness, web or not. Each part gets one action:
   - Keep: it fits.
   - Prune: it doesn't apply. Remove the part and every reference to it (agent lines, index entries in the project's `CLAUDE.md`, `settings.json` rules, `launch.json` servers, CI placeholders, the briefs' Verify commands). E.g. the DatoCMS parts on a Sanity project; the Vue, SCSS and GSAP topics, the Stylelint step and the visual pass on a Python server.
   - Adapt: it applies differently. Rewrite it for the project, merging with what is there. E.g. `.project/config.json` with the config answers, the lint, typecheck and test commands in briefs and CI, the CI provider's workflow, the dev servers in `launch.json`, a code-rules topic for the project's language. Base new rules on the project's own configs and code, and have the developer decide the ones that are a matter of taste. The `settings.json` allow rules for the scripts in `expectedScripts` are not an Adapt: the Scripts step of [apply.md](${CLAUDE_SKILL_DIR}/apply.md) adds them.

   The stack itself goes elsewhere, not in the fit: a stack choice that is a critical decision gets an ADR, as Conductor's Project records say, and an app-code change the choice needs (removing the unused CMS, setting up i18n) goes in the `## Consequences` of that ADR. A stack item not decided yet (hosting, say) becomes a question record in `.project/questions/`, in Conductor's format. The README gets the stack facts it lacks when the fit is applied.
5. Show `.project/harness-fit.md` to the developer. They correct it, and each non-obvious change (a rule written for the language, a guard or a check removed) needs their explicit agreement. Repeat until the developer agrees.
6. Then follow [approval.md](${CLAUDE_SKILL_DIR}/approval.md): the lead developer approves the file. Continue with [apply.md](${CLAUDE_SKILL_DIR}/apply.md) only once it is approved; a developer who isn't the lead commits it unapproved and stops.

## The file

Write `.project/harness-fit.md` in this shape (the values are examples):

```markdown
---
approved-by:
approved:
---

# Harness fit

Paths are in the harness's full copy, except the project files under `.project/`, `.claude/` and `CLAUDE.md`. Each update re-applies this list to a fresh copy.

- **`.project/config.json`**: Adapt
  - Assumes: the template's datasets, widths and no expected scripts
  - Change: `protectedDatasets` `["production"]`; `resolutions` `[375, 1200, 1440]`; `expectedScripts` `["lint", "test"]`
- **`skills/write-code/scss.md`**: Prune
  - Assumes: SCSS and Stylelint
  - Change: remove the topic and its references
- **Kept as is**: the `reviewer` and `tester` agents
```

The frontmatter is flat and empty when written, as in the brief. The line under the heading is as shown: harness paths are in the plugin's full copy, not the project's fitted one, so each update re-applies the same list to a fresh copy where the pruned files exist again. Nothing else goes before the bullets: no stack summary and no links to records. The stack is in the README and the ADRs, and a link would tie the approved fit to a record id that a replaced ADR deletes. Then one bullet per part: the part in bold with its action, then `Assumes:` (what it assumes) and `Change:` (what changes; none for Keep). Parts that are Keep may share one `**Kept as is**` bullet.

The `.project/config.json` bullet comes first. Its `Change:` gives the answers as JSON values: `protectedDatasets`, `resolutions` and `expectedScripts`, a list of `package.json` script names (`[]` means none). Leave out a key the project has no use for. If everything else fits, one `**Kept as is**` bullet follows it; the file is approved as usual.
