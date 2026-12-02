# Cortvi plugins

The `cortvi` marketplace of Claude Code plugins, one package each.

| Package | Plugin |
|---|---|
| [web-agentic-harness](packages/web-agentic-harness/) | Agent-driven web development: Nuxt with Sanity (or another headless CMS), in a pnpm + turbo monorepo on GitHub |
| [claude-mods](packages/claude-mods/) | Not started yet |

## Add the marketplace

A project's `.claude/settings.json` loads a plugin in a new session, after the workspace trust dialog. The keys, for `web-agentic-harness`:

```json
{
  "extraKnownMarketplaces": {
    "cortvi": {
      "source": { "source": "github", "repo": "cortvi/web-agentic-harness" },
      "autoUpdate": true
    }
  },
  "enabledPlugins": {
    "web-agentic-harness@cortvi": true
  }
}
```

Its [README](packages/web-agentic-harness/README.md) has the rest of the install.

## Development

Node 24 and pnpm 12, pinned in `package.json`.

1. `pnpm install`
2. `pnpm test` runs the tests of every package.

CI runs them on Ubuntu and Windows: `.github/workflows/test.yml`.
