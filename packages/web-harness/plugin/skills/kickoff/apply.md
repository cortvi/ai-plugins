# Apply the fit

Start only once `.project/harness-fit.md` is approved: `approved-by` and `approved` filled ([stack-fit.md](${CLAUDE_SKILL_DIR}/stack-fit.md)). Apply what the file says, not what was said in chat.

1. Edit the harness copy and the project files `/init-harness` deployed to match the fit: every Prune and Adapt, with every reference to the part. The `.project/config.json` bullet writes `protectedDatasets`, `resolutions` and `expectedScripts` into the file, keeping its other keys. A key the bullet leaves out stays as it is.
   A pruned hook goes in two steps. This session runs the hooks it loaded at start, so a hook whose script is gone fails, and `onFailure: block` turns that into a block of every tool it matches: shell calls for the guards, edits for the kickoff gate. First remove its entry from `hooks/hooks.json` and keep its scripts. Then stop and ask the developer to run `/reload-plugins --force`, and to reload the window (F5) if a tool call is still blocked after it. Delete its scripts once they say it's done.
2. Add to the project README the stack facts it lacks (the CI provider, say), merged into the README's own sections, with the developer's agreement. With no README, create a short one with the stack. Either way it gets a `## Deployments` section near the top, with the links known so far (each site and its environments, the CMS and shortcuts into it), never a branch or PR preview deploy, which goes stale; with none known yet, it says so. What is not decided yet isn't a fact: its question record holds it. The README goes in the `Setup: kickoff` commit.
3. Rewrite what the project kept from the template it started from, unless the developer says to keep it:
   - Placeholder names: the root `package.json` `name`, the README title, the site name the CMS and the SEO show (the boilerplate's `nuxt-boilerplate`, `Nuxt + Sanity boilerplate` and `siteName` in `packages/sanity/seo.ts`). Ask the developer for the project's name, with the brief's as the best guess, and use its kebab-case form for package names. Workspace names (`web`, `cms`, `@repo/sanity`) aren't placeholders, and a name the project already chose stays.
   - Text about the template instead of the project: every README's description and steps written for the template (the boilerplate's root and `apps/web` READMEs), rewritten for the project from the brief and the stack.
   - Every `TODO` and `FIXME` in the code, tests aside, becomes an open question record (Conductor's Project records), to the role that decides it (the designer for colors and fonts, say); one that already has a record keeps it. A placeholder value nobody has given yet (copy, a favicon) isn't invented: it is a question too.
   - The CI workflow's placeholder env values stay: they are fake on purpose (CI).

   You rewrite `package.json`, the READMEs and the records; a change in app code goes to the `web-harness:implementer` with a brief. All of it goes in the `Setup: kickoff` commit.
4. Continue with the fitted copy, skipping the steps it removed. `files/` mirrors the target paths: copy or merge from `${CLAUDE_SKILL_DIR}/files/`, as the fit left them: skip a row it pruned, and for one it adapted write the adapted version.

| Target | How |
|---|---|
| `package.json` | See Scripts |
| `.github/workflows/ci.yml` | See CI |

## Scripts

For each script in `expectedScripts` (`.project/config.json`) that the root lacks, add one that does nothing while no package defines it and runs it once one does:

- With a `turbo.json`: `"<name>": "turbo run <name>"`, and the task in `turbo.json` if missing (turbo succeeds when no package has the script, but fails on a task `turbo.json` lacks), mirroring the project's existing tasks (e.g. `dependsOn`, `cache`), `{ "cache": false }` otherwise.
- A pnpm workspace without turbo: `"<name>": "pnpm -r --if-present run <name>"`.
- A single package: report it, don't add.
- No `package.json`, or another package manager: the fit says where the scripts live (the project's task runner, the `status` script included) and which command replaces `pnpm status` and the others wherever the copy names them.

Then allow each script in `expectedScripts` that `.claude/settings.json` doesn't allow yet, with the rules the template has for its own scripts: `Bash(pnpm <name> *)`, `PowerShell(pnpm <name> *)`, and the pair `Bash(pnpm --filter * <name>)` and `PowerShell(pnpm --filter * <name>)`. Use the package manager and task runner the fit set when it isn't pnpm.

## CI

The workflow the fit left, for the project's CI provider, language and commands; the rules below are written for the default `ci.yml`. A project may have a lint-only `.github/workflows/lint.yml`. `ci.yml` runs lint, typecheck and test, so it replaces `lint.yml`: lint would otherwise run twice.

- No `ci.yml`: create it. If `lint.yml` exists and only runs `pnpm lint`, tell the developer it is superseded and delete it in the same commit after they agree. Leave any other workflow alone.
- `ci.yml` exists: don't overwrite it. Show the developer the difference and merge only what they approve.
- Read `.env.example`: every variable the code needs for lint, typecheck and tests gets a placeholder value in the workflow's `env`; keep the placeholders already there.

## ESLint

Skip it if the fit pruned it. Another linter or language: the fit's lint step follows the same pattern (the agreed rules added to the project's config, the fixer, then the check, what is left to the `implementer`). Set up the project's ESLint config as its existing config plus the agreed rules it lacks: merge `files/eslint/` as its README says, keeping the existing config's rules except the `'off'` entries that README's step 3 deletes. Then run `pnpm lint:fix` and `pnpm lint`. Send what the fixer leaves to the `web-harness:implementer` with a brief (Verify: `pnpm lint`); its result goes in the `Setup:` commit. A hit that is necessary (the code is right and the rule can't express it) the implementer reports instead of disabling: the developer decides, and an approved one keeps a disable comment with its reason, through a new brief. Never loosen or disable a rule in the config.

## Stylelint

Skip it if the fit pruned it. Set up the CSS rules: merge `files/stylelint/` as its README says. Merge, never overwrite: keep what the scripts and any existing Stylelint config already have. Then run `pnpm lint:fix` and `pnpm lint` again, now covering both, and handle what remains the same way as in ESLint.
