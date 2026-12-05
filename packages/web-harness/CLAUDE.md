# Web Harness

Index only: read the file that matches your task. This package is the `web-harness` Claude Code plugin, not a project that uses it. Paths are relative to this folder, except where noted.

## State

Still being built, not yet used on a real project.

- Built: the Conductor output style, the workers (`implementer`, `tester`, `web-tester`, `reviewer`), the `init-harness` and `write-code` skills, the hooks (session start, shell guard, CMS guard) and the `.project/` status and coverage scripts that `/init-harness` copies into a project.
- Not built: `/kickoff`, `/pr`, `/cleanup`, `/explain`, `/correct` and `/project-setup`. The plugin files already refer to them as not built yet; that is expected, not a gap.
- Open: Claude Code behaviour the docs don't settle is an open test in `notes/tests.md`; everything else unresolved is in `notes/design.md`, Open items.

## Process

- Why the harness works the way it does: `docs/philosophy.md`
- Build spec: `notes/design.md`. It holds what isn't built and the reasoning behind what is; "Where each part goes" maps each section to its plugin file. A change to a built part updates the section that describes it.
- Claude Code facts: checked against the [Claude Code docs](https://code.claude.com/docs/en/) and linked inline, never from memory. Sources and credits: `notes/sources.md`
- Unit tests: `pnpm test` (Node 24 and pnpm 12, pinned in the repo root `package.json`). CI runs them on Ubuntu and Windows: `.github/workflows/test.yml` at the repo root
- Commits: Conventional Commits, a lowercase subject, a body of bullets with the why.
- User-facing install and daily workflow: `README.md`

## Plugin (`plugin/`, the only folder Claude Code loads)

- Conductor's rules and the terms they use → `output-styles/conductor.md`
- Workers and their brief formats → `agents/<worker>.md`
- Code style the workers follow → `skills/write-code/SKILL.md`, with `vue.md`, `scss.md`, `gsap.md`, `accessibility.md`
- Emoji meanings, for generated files and reports → `emoji.md`
- Project setup → `skills/init-harness/SKILL.md`; the files it writes into a project → `skills/init-harness/files/`
- Hooks → `hooks/hooks.json`; their scripts → `scripts/` (`shell.mjs` is the command parser `shell-guard.mjs` and `cms-guard.mjs` share; `lib.mjs` the hook plumbing)
- Manifests → `plugin/.claude-plugin/plugin.json`, and `.claude-plugin/marketplace.json` at the repo root (marketplace `cortvi`; projects don't deploy through it: they carry a copy of `plugin/` in `.claude/skills/web-harness/`)

## Tests (`tests/`)

- A script's tests → `<script>.test.mjs` (`shell.mjs` is tested through both guards); shared fixtures → `helpers.mjs`; `index.js` loads every test file
- The plugin files themselves (frontmatter, `hooks.json`, the `init-harness` templates and file table) → `plugin-files.test.mjs`
- The lint rules `init-harness` ships → `eslint/`
