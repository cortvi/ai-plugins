---
name: test-effect
description: Tune an effect by eye with a temporary control panel. Create wires a draggable Tweakpane panel to the effect's parameters, in the app that runs it, shown on every build except production, with presets and preset folders saved in the browser and moved as JSON files. Apply writes the chosen values into the code and removes the panel. Clean removes the panel without applying anything. Every file and line the project gets carries a `test-effect` marker with the effect id, tracked by a question record. Run by the developer only, from the repo root, with the effect already in the code.
disable-model-invocation: true
---

# Test effect

Run when an effect (a shader, an animation, a layout effect) needs tuning by eye. Conductor does the work: the developer starts it. The panel is temporary: it exists until the developer picks the values, and then it is removed.

Questions to the developer follow Conductor's Communication rules. The work follows the Change flow in Conductor's rules: agree the change in chat first, brief the `implementer`, run the Machine gate, and commit only when the developer says so.

## Before starting

1. If the SessionStart note says Conductor isn't the active output style, tell the developer to start a new session at the repo root and stop: the rules below rely on Conductor.
2. Check the working directory is the repo root (`git rev-parse --show-toplevel`). If not, tell the developer and stop.
3. Pick the mode from the arguments:
   - `apply <effect id>`: Apply.
   - `clean <effect id>`: Clean.
   - Anything else is the effect to tune: Create. With no arguments, ask which effect.
4. For Apply and Clean, run `git grep "test-effect: <effect id>" -- ':!.claude'` (the harness copy in `.claude/` mentions the marker too). No match means the effect has no panel: say so and stop.

## Where the panel lives

- In the app that runs the effect in development and on non-production deploys. A site's effect: its own app.
- A library's effect: the app that hosts the library in development (its playground). The library exposes a temporary setter for the parameters, marked like the rest. A library never ships panel code.

## Create

1. Find the effect's code. Ask the developer (one list): which parameters to expose, the core ones or the ones still being decided, each with its range and step; the target element, so the panel shows only while it is in view (the effect's canvas or container); and, for an animation, whether it needs a replay button and a time scale. The effect's current constants are the defaults: never invent them.
2. Agree the change in chat: the effect, the parameters, where the panel will live and what it adds to the app.
3. Wire the runtime if the app doesn't depend on it yet (Runtime, below).
4. Brief the `implementer` for the wiring:
   - Import the panel with `await import('@web-harness/test-effect')` only behind `if (TEST_EFFECT_ENABLED)`, imported from the app's `test-effect-enabled.ts`, so a production bundle has none of it.
   - Call `createEffectPanel` ([index.ts](${CLAUDE_SKILL_DIR}/files/test-effect/index.ts) holds the API and its types) with `project` the root `package.json` `name`, `id` the effect id in kebab-case, the `target`, and a `params` entry per parameter whose `value` is the code's current constant.
   - `onChange` calls the effect's existing parameter path. If the effect has none (a constant read once), the brief splits that path out first, so the panel and the code share it.
   - `onReplay` and `onTimeScale` only when the developer asked.
   - Dispose the panel when the effect's component unmounts.
   - Every temporary line or block in an existing file has `test-effect: <effect id>` in a comment right above it, and every new file starts with a comment holding it.
5. Write the question record (Records, below).
6. Run the Machine gate and report. Give the developer the notes (Notes, below).

## Runtime

The runtime is the workspace package `@web-harness/test-effect`, in the harness copy at [files/test-effect/](${CLAUDE_SKILL_DIR}/files/test-effect/). It is never copied into an app. Wire it once per repo and once per app; skip what is already there.

1. The project never edits or marks the package's files: a change to the runtime goes to the plugin.
2. If the workspace doesn't list the package, add its path (`.claude/skills/web-harness/skills/test-effect/files/test-effect`): pnpm's `pnpm-workspace.yaml` `packages`, with a `# test-effect: runtime` comment above the line; npm, Yarn and Bun: the root `package.json` `workspaces`. A repo with no workspace gets one listing only the runtime (the root package is always part of a workspace). Check the root `.gitignore` covers a nested `node_modules`: the package's own installs land inside `.claude/`.
3. Add `@web-harness/test-effect` as a dev dependency of the app with the package manager's workspace protocol (`workspace:*` in pnpm, Yarn and Bun; `*` in npm), then install. Tweakpane comes with it as the package's own dependency. The developer chose Tweakpane for this skill, so it needs no gate: state it as a decision in chat, as Conductor's Dependencies say.
4. Write the production gate into a new app file, `<app source dir>/test-effect-enabled.ts`, which starts with a `// test-effect: runtime` comment and exports `TEST_EFFECT_ENABLED`. The panel shows on every build except production, and a dev-mode flag (`import.meta.dev`, `import.meta.env.DEV`) is the wrong test: staging and preview builds are production-mode builds. The check is the hosting platform's own deploy-context variable, so no env var is added. Find the host in the README's Deployments, its config file (`vercel.json`, `netlify.toml`) or the CI, then read its docs for the variable:
   - Vercel: `VERCEL_ENV` (`production`, `preview` or `development`), which Vercel copies under the framework's public prefix on production and preview deploys (`VITE_VERCEL_ENV`, `NUXT_ENV_VERCEL_ENV`). A custom environment reads `preview`.
   - Netlify: `CONTEXT` (`production`, `deploy-preview`, `branch-deploy` or `dev`), set only at build time: the app's build config passes it into the bundle (Vite's `define`, say) as a constant the gate file declares (`declare const`).
   - Another host: its equivalent.

   The check is "not `production`", so local development, where the variable is unset, shows the panel. It is read at build time, so the bundler drops the panel code from production.
   - No host variable (a self-hosted deploy, say): adding one is human gate 4 (env, deploy). Ask. Never guess one.
   - If the developer says the app is never deployed to production (a playground), the constant is `true`, with a comment saying why.
5. The question record names the workspace line, the dev dependency and the gate file, so Clean can remove them.

## Records

Follow Conductor's Project records.

- Each effect under test has an open question record: `to` the role that decides the look (the designer, or the developer when no role does), `blocking: false`, `packages` the package that holds the effect. The question asks which values the effect keeps. Its options are the code's current values and the developer's favourite preset once there is one, so at creation the first option is to keep the current values.
- Its Context links every file the panel added or edited, the runtime wiring (when this effect added it), and names the `test-effect: <effect id>` marker to search. Its References link the effect's constants file.
- If a record for that decision already exists (a TODO's, say), extend it instead of adding a second one.

## Apply

The developer decides the values. Claude can't read the browser's storage, so they come as one of:

- the path of an exported preset file (`<effect>--<name>.preset.json`);
- the panel's "Copy as code" output, pasted in chat.

Then:

1. Write the values into the effect's source constants: the values the effect uses without the panel. Agree the change in chat first, with the values listed, and brief the `implementer`.
2. Run Clean for the effect.
3. Run the Machine gate and report.

## Clean

Removes the effect's panel without applying anything.

1. `git grep "test-effect:" -- ':!.claude'` lists everything temporary the project added. Remove, for `<effect id>`, every file and every marked line or block, and the effect's question record. Brief the `implementer` for the code.
2. If no other effect's markers remain in that app, remove the app's gate file and its dev dependency. If no app depends on the package any more, remove the workspace line (and the workspace file, if only it was there). Then install.
3. Run `git grep "test-effect:" -- ':!.claude'` again: what is left must be only other effects' markers. Report it.
4. Run the Machine gate and report.

## Notes

Tell the developer, in a few lines:

- `Alt+Shift+H` hides every panel on the page, for clean screenshots.
- Presets live in this browser and are never committed. To share or keep them, export them as JSON files: a preset, or a whole folder.
- Panels show on every build except production, and only while their target is in view.
- Several panels (other effects, other apps on the same page) don't interfere.
- When the values are decided, run `/test-effect apply <effect id>`; to drop the panel, `/test-effect clean <effect id>`.
