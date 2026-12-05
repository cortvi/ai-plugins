# ESLint files

What `/init-harness` adds to a project's ESLint setup. It only adds the agreed rules the project's existing config lacks: its other rules stay, except the `'off'` entries step 3 deletes.

| File | What it is |
|---|---|
| `harness.mjs` | The rules as flat-config objects: `default` (every project) and `typeAware` (only with type-aware linting) |

## How `/init-harness` merges it

If the apps' `eslint.config.mjs` import a shared lint config package (e.g. `packages/linting-config/eslint.mjs`, imported as `@repo/linting-config/eslint`), the rules go there, so every app gets them. Otherwise they go in the linted app.

1. Copy `harness.mjs`. Shared package: next to the shared config file (`packages/linting-config/harness.mjs`). Otherwise: into an `eslint/` folder next to the `eslint.config.mjs` of the linted app (a monorepo: `apps/web/eslint/`). The project's own lint covers it, and it passes. On a re-run, compare the project's copy and config with this one and merge case by case; the developer validates the result.
2. Add the import and spread `harness` last, so the agreed rules win.
   - Shared package: in the shared config file, spread `...harness` as the last entries of its exported array:

     ```js
     import harness from './harness.mjs';

     export default [
       // ...the existing entries, untouched
       ...harness
     ];
     ```

     The Vue rules in `harness.mjs` are scoped to `**/*.vue`, so an app without the Vue plugin (a Sanity studio) is unaffected.
   - No shared package: in `eslint.config.mjs`, as the last argument of the config call:

     ```js
     import harness from './eslint/harness.mjs';

     export default withNuxt(
       // ...the existing arguments, untouched
       ...harness
     );
     ```

3. Delete the project's `'off'` entries for rules the fragment turns on (`@stylistic/list-style`, `@stylistic/brace-style`, `vue/html-self-closing`, `vue/attributes-order`): they are overridden and would mislead. With a shared package, each app's own config comes after the shared one, so this applies to the shared config and every config that consumes it. Example from the boilerplate: the shared config has `'@stylistic/list-style': ['off']` and `'@stylistic/brace-style': ['off']`; `apps/web/eslint.config.mjs` has `'vue/html-self-closing': ['off']` and `'vue/attributes-order': ['off']`.
4. Only if the project has type-aware linting (`parserOptions.projectService` or `project` in its config), also spread `typeAware` (`import harness, { typeAware } from ...`, then `...typeAware`): both rules need type information.
5. Install in the package that holds `harness.mjs` (the shared package, or the linted app), as devDependencies (a shared package: where it keeps its other ESLint plugins): `eslint-plugin-import-x@^4.18.0` (for the `'top'` value of `warnOnUnassignedImports`) and `eslint-plugin-jsdoc`. `@stylistic/eslint-plugin` must be version 6 or later: `list-style` is called `exp-list-style` in 5. Everything else comes with the existing config (the Vue and TypeScript plugins, ESLint). `@nuxt/eslint-config` already bundles `eslint-plugin-import-x` but registers it as `import`; the fragment registers its own copy as `import-x`, so there is no clash. If the project already registers `import-x` or `jsdoc` itself, drop that plugin from the first object of the project's copy of `harness.mjs`. `@nuxt/eslint-config` registers `jsdoc` when its `tooling` feature is on (`eslint: { config: { tooling: true } }`), and matching versions doesn't avoid the clash: pnpm can keep two copies of the same version.

## Rules

| Rule | Notes |
|---|---|
| `@stylistic/brace-style` | `allman` with `allowSingleLine`: the opening brace goes on its own line; a block written on one line may stay there. It overrides the project's own `brace-style` because the fragment is spread last |
| `@stylistic/nonblock-statement-body-position` | `beside`: a statement without braces starts on its condition's line (`if (!navbar) return;`) |
| `eqeqeq` | `always` |
| `func-style` | `expression`: utils are arrow consts |
| `no-magic-numbers` | `ignore: [-1, 0, 1, 2]`, `ignoreArrayIndexes`, `enforceConst`. Numbers as object property values are not checked (the rule's default). Off in test files (`*.test.*`, `*.spec.*`): their inputs and expected values are literals |
| `import-x/order` | Groups `builtin`, `external`, `internal` (with the `~/`, `~~/` and `#` aliases), `parent`, `sibling`, `index`; `warnOnUnassignedImports: 'top'` puts side-effect imports (SCSS) before every other import. Auto-fixable, except the warnings about side-effect (unassigned) imports: move those by hand |
| `jsdoc/require-jsdoc`, `require-param`, `require-returns` | `publicOnly`: exported arrows and functions. `require-param` and `require-returns` check every function that has a JSDoc block, exported or not. The fixers are off, so a missing JSDoc is written by hand instead of stubbed empty |
| `@stylistic/list-style` | Object literals, type literals and interfaces with two or more members get one member per line, with a line break after `{` and before `}`; a one-member object may stay inline or be broken (`singleLine.maxItems: 1`). Destructuring, imports, exports, enums, arrays, call arguments, parameters and type parameters are `off`. It replaces the deprecated `object-curly-newline` and `object-property-newline`. The `customize` preset of `@stylistic` turns `list-style` on with its defaults, so the fragment has to come after it: it is spread last |
| `vue/html-self-closing` | `html.void: 'always'` |
| `vue/attributes-order` | `v-if`, `v-else-if` and `v-else` last, so after the events; every other group in any order. The rule's `CONDITIONALS` group also holds `v-show` and `v-cloak`, so they go last too |
| `typeAware` | `@typescript-eslint/prefer-nullish-coalescing`, and `@typescript-eslint/naming-convention` with `types`: UPPER_SNAKE for module-level `const` booleans, numbers and strings |

Not expressible with stock rules, so it stays in the `write-code` skill (vue.md): "when attributes break onto several lines, `class` stays on the tag's opening line".
