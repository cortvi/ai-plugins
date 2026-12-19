# Web Harness

Index only: read the file that matches your task. This package is the `web-harness` Claude Code plugin, not a project that uses it. Paths are relative to this folder, except where noted.

## State

Still being built, not yet used on a real project.

- Built: the Conductor output style, the workers (`implementer`, `tester`, `web-tester`, `reviewer`), the `init-harness`, `kickoff`, `pr`, `test-effect`, `worker-rules` and `write-code` skills, the hooks (session start, shell guard, CMS guard, kickoff gate) and the `status` and `coverage` scripts that generate `.project/status.md` and `.project/coverage.md` and run from the plugin.
- Not built: `/correct` and `/launch-check`, and the `source-driven-development` skill. The plugin files already refer to them as not built yet; that is expected, not a gap.
- Open: Claude Code behaviour the docs don't settle is an open test in `notes/tests.md`; everything else unresolved is in `notes/design.md`, Open items.

## Process

- Why the harness works the way it does: `docs/philosophy.md`
- Build spec: `notes/design.md`. It holds what isn't built and the reasoning behind what is; "Where each part goes" maps each section to its plugin file. A change to a built part edits its plugin file, and `design.md` only when the reasoning changes: a part that gets built moves to its plugin file and leaves only its why here.
- Claude Code facts: checked against the [Claude Code docs](https://code.claude.com/docs/en/) and linked inline, never from memory. Sources and credits: `notes/sources.md`
- Unit tests: `pnpm test` (Node 24 and pnpm 12, pinned in the repo root `package.json`). CI runs them on Ubuntu and Windows: `.github/workflows/test.yml` at the repo root
- Atomization is the default: no long files. A script is a folder of modules (an entry file plus one module per concern), and tests are one file per `describe` (or group) in a folder named after what they test, so diffs stay readable and agents load only the part they need. Judge by concern, not one function per file; a file should read at a glance.
- Commits: Conventional Commits, a lowercase subject, a body of bullets with the why.
- User-facing install and daily workflow: `README.md`

## Plugin (`plugin/`, the only folder Claude Code loads)

- Conductor's rules and the terms they use → `output-styles/conductor.md`
- Workers, their briefs and return formats → `agents/<worker>.md`; the rules all four share (the brief, the limits, `Blocked:`) → `skills/worker-rules/SKILL.md`
- Code style the workers follow → `skills/write-code/SKILL.md`, with `vue.md`, `scss.md`, `gsap.md`, `accessibility.md`, `cms.md`
- Emoji meanings, for generated files and reports → `emoji.md`
- Project deploy → `skills/init-harness/SKILL.md`; the files it writes into a project → `skills/init-harness/files/`
- The brief, the stack fit check, the harness fit (`.project/harness-fit.md`) and its application → `skills/kickoff/SKILL.md`; the lint config templates and the CI workflow it writes → `skills/kickoff/files/`
- The PR flow: simplify, review and its findings, the full gate, the briefing and the PR opening → `skills/pr/SKILL.md`, with `review.md` and `briefing.md`
- The temporary effect-tuning panel, its three modes, the production gate and the markers and record that track it → `skills/test-effect/SKILL.md`; the runtime, a workspace package apps depend on → `skills/test-effect/files/test-effect/`
- Hooks → `hooks/hooks.json`; their scripts → `scripts/`, a folder per hook run through its `index.mjs`, which only wires stdin and stdout (`shell-guard/`, `cms-guard/`, `kickoff-gate/`, `session-start/`; each guard's decision is a pure `decide.mjs`, and `cms-guard/tools.mjs` is its table of CMS CLIs), with `shared/` the hook plumbing, `shared/shell/` (the command parser both guards use: the tokenizer and its modules, `parse.mjs`, `programs.mjs` for the programs a segment runs, `expansion.mjs`), the approval and config reading the kickoff gate and `status` use, and the code the `status` and `coverage` scripts share. Code used by more than one script folder lives in `shared/`: no folder imports from another folder but `shared/`
- The `status` and `coverage` scripts → `scripts/status/` and `scripts/coverage/`, each run through its `index.mjs`, with `scripts/shared/` the modules both use. A project's `pnpm status` and the SessionStart hook run them from the plugin: nothing is copied into `.project/`
- Manifest → `plugin/.claude-plugin/plugin.json`. The repo's `cortvi` marketplace doesn't list this plugin: projects carry a copy of `plugin/` in `.claude/skills/web-harness/`

## Tests (`tests/`)

- A hook script's tests → `shell-guard/`, `cms-guard/`, `kickoff-gate/`, `session-start/` and `shared/`, one `<describe-name>.test.mjs` per `describe`, with the fixtures of each folder in its `fixtures.mjs` (`shared/shell/` is tested through both guards, and `shared/` also holds `cli.test.mjs`); a guard's tests call its `decide` in-process, and only its `the-hook-entry.test.mjs` and the fail-closed and bypass-mode tests spawn the script; shared fixtures (the PreToolUse input builder and asserts included) → `helpers.mjs`; `pnpm test` runs every `*.test.mjs` in a process of its own (`node --test` with a glob), so files never share state
- The plugin files themselves (frontmatter, `hooks.json`, the `init-harness` and `kickoff` templates, file tables, skill links, the skills the workers preload, the `test-effect` runtime package and the brief and `harness-fit.md` formats) → `plugin-files/`, the same way
- The `status` and `coverage` scripts' tests → `status/` and `coverage/`, one `<describe-name>.test.mjs` per `describe`, with the fixtures of each folder in its `fixtures.mjs` (`status/` also has `records.mjs`, the sample records and `writeRecord`, which writes one into a project; both build on `helpers.mjs`); they run the entry file in the plugin's `scripts/` end to end
