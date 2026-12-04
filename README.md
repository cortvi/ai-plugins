# Cortvi plugins

Claude Code plugins, one package each.

| Package | Plugin |
|---|---|
| [web-harness](packages/web-harness/) | Agent-driven web development: Nuxt with Sanity (or another headless CMS), in a pnpm + turbo monorepo on GitHub |
| [claude-mods](packages/claude-mods/) | Not started yet |

## Use a plugin

Each package's README says how to deploy its plugin. `web-harness` is copied into the project as `.claude/skills/web-harness/` and committed: see its [README](packages/web-harness/README.md).

## Development

Node 24 and pnpm 12, pinned in `package.json`.

1. `pnpm install`
2. `pnpm test` runs the tests of every package.

CI runs them on Ubuntu and Windows: `.github/workflows/test.yml`.
