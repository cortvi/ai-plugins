# Cortvi plugins

Index only: read the file that matches your task. This repo is the `cortvi` marketplace of Claude Code plugins, one package each under `packages/`.

## Packages

- `web-agentic-harness`: the agentic harness for Nuxt web development → `packages/web-agentic-harness/CLAUDE.md`
- `claude-mods`: not started yet → `packages/claude-mods/README.md`

## Process

- `pnpm test` at the root runs every package's tests. CI does the same on Ubuntu and Windows: `.github/workflows/test.yml`
- Commits: Conventional Commits, a lowercase subject, a body of bullets with the why.
- A new plugin is a `packages/<name>/` with `plugin/` as its runtime, the only folder Claude Code loads. It is listed in `.claude-plugin/marketplace.json` only once it has something to install.
