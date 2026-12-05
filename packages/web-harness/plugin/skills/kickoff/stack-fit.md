# Stack fit check

Nothing is written until the remodel is approved (step 4).

1. Detect the stack. Read the repo: manifests and lockfiles of any language, framework and CMS configs, style, lint and format configs, test setup, CI workflows, Dockerfile and hosting config, `.env.example`, the README. An empty or new project has nothing to detect: the developer's answers are the stack.
2. Interview the developer in chat, all together, with the stack the project uses or will use: language and runtime, framework, package manager and monorepo tool, CMS or data backend, styling, tests, lint and format, CI, hosting and deployment, and anything else that shapes how code is written here. Read the approved `.project/brief.md` for what it implies: the languages it names mean i18n, who edits the content means a CMS or not. Give each question its best guess from step 1 and the brief (or "not found"). In the same message ask the two config answers:
   - `protectedDatasets`, only if the project keeps a CMS or data backend with protected environments: the datasets and environments that are protected (default by the one found: Sanity `["production"]`, Dato `["main"]`, both or unclear `["production", "main"]`; list the project's real ones).
   - `resolutions`, only if the project keeps a web UI: the widths in px of the human visual pass (default: the template's list).

   Follow up on what stays unclear. On a re-run, keep the answers already in `.project/config.json` and ask only if the developer wants to change them.
3. Compare the answers with what each part of the harness copy, `.claude/skills/web-harness/`, assumes. Find the assumptions by reading the copy, not from memory: the output style, the agents, the skills and their topic files (`write-code` and the rest), the hooks and their scripts (`cms-guard` and the rest), and the files `/init-harness` deployed into the project (`CLAUDE.md`, `.claude/settings.json`, `.claude/launch.json`, `.project/config.json` and the scripts) and `/kickoff` writes (under `${CLAUDE_SKILL_DIR}/files/`: the CI workflow and the lint configs). A part that names a technology, a command (`pnpm lint`), a tool or a file the project doesn't use is a mismatch, and so is every reference to one.
4. Propose the remodel as one table (Part, Assumes, Action, Change) plus a line on what stays as is. The harness becomes the project's harness, web or not. Each part gets one action:
   - Keep: it fits.
   - Prune: it doesn't apply. Remove the part and every reference to it (agent lines, index entries in the project's `CLAUDE.md`, `settings.json` rules, `launch.json` servers, CI placeholders, the briefs' Verify commands). E.g. the DatoCMS parts on a Sanity project; the Vue, SCSS and GSAP topics, the Stylelint step and the visual pass on a Python server.
   - Adapt: it applies differently. Rewrite it for the project, merging with what is there. E.g. the lint, typecheck and test commands in briefs and CI, the CI provider's workflow, the dev servers in `launch.json`, a code-rules topic for the project's language. Base new rules on the project's own configs and code, and have the developer decide the ones that are a matter of taste.

   The choices that need app-code changes (removing the unused CMS, setting up i18n) go in the table too, as the change the Part needs, run later through the change flow.

   The developer approves the plan, and each non-obvious change (a rule written for the language, a guard or a check removed), before anything is written. Then continue with [apply.md](${CLAUDE_SKILL_DIR}/apply.md), following the remodeled copy instead of the defaults there and skipping the steps it removed. If everything fits, say so and go on.
