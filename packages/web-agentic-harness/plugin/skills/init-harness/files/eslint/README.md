# ESLint files

What `/init-harness` adds to a project's ESLint setup. These files only add the agreed rules the project's existing config lacks: its other rules stay, except the `'off'` entries step 3 deletes.

| File | What it is |
|---|---|
| `braces.mjs` | The local rule `harness/braces`, auto-fixable. The opening brace goes on its own line (Allman), except when the block's body is exactly one line: then it stays on the statement line. A statement without braces must start on the line of its condition (`if (!navbar) return;`; a statement that starts there may continue below it). The fix for a statement on a later line wraps it in braces. Comments count as body lines. Empty blocks and standalone blocks are left alone. A comment between the header and the brace, or before an unbraced statement, is reported but not moved |
| `harness.mjs` | The rules as flat-config objects: `default` (every project) and `typeAware` (only with type-aware linting) |

## How `/init-harness` merges them

1. Copy both files into an `eslint/` folder next to the `eslint.config.mjs` of the linted app (a monorepo: `apps/web/eslint/`). The project's own lint covers them, and they pass it. On a re-run, compare the project's copies and config with these and merge case by case; the developer validates the result.
2. In `eslint.config.mjs`, add the import and spread `harness` as the last argument of the config call, so the agreed rules win:

   ```js
   import harness from './eslint/harness.mjs';

   export default withNuxt(
     // ...the existing arguments, untouched
     ...harness
   );
   ```

3. Delete the project's `'off'` entries for rules the fragment turns on (`vue/html-self-closing`, `vue/attributes-order`): they are overridden and would mislead.
4. Only if the project has type-aware linting (`parserOptions.projectService` or `project` in its config), also spread `typeAware` (`import harness, { typeAware } from ...`, then `...typeAware`): both rules need type information.
5. Install in the linted app, as devDependencies: `eslint-plugin-import-x@^4.18.0` (for the `'top'` value of `warnOnUnassignedImports`) and `eslint-plugin-jsdoc`. `@stylistic/eslint-plugin` must be version 6 or later: `list-style` is called `exp-list-style` in 5. Everything else comes with the existing config (the Vue and TypeScript plugins, ESLint). `@nuxt/eslint-config` already bundles `eslint-plugin-import-x` but registers it as `import`; the fragment registers its own copy as `import-x`, so there is no clash. If the project already registers `import-x` or `jsdoc` itself, drop that plugin from the first object of the project's copy of `harness.mjs`.

## Rules

| Rule | Notes |
|---|---|
| `harness/braces` | See the table above |
| `eqeqeq` | `always` |
| `func-style` | `expression`: utils are arrow consts |
| `no-magic-numbers` | `ignore: [-1, 0, 1, 2]`, `ignoreArrayIndexes`, `enforceConst`. Numbers as object property values are not checked (the rule's default) |
| `import-x/order` | Groups `builtin`, `external`, `internal` (with the `~/`, `~~/` and `#` aliases), `parent`, `sibling`, `index`; `warnOnUnassignedImports: 'top'` puts side-effect imports (SCSS) before every other import. Auto-fixable, except the warnings about side-effect (unassigned) imports: move those by hand |
| `jsdoc/require-jsdoc`, `require-param`, `require-returns` | `publicOnly`: exported arrows and functions. `require-param` and `require-returns` check every function that has a JSDoc block, exported or not. The fixers are off, so a missing JSDoc is written by hand instead of stubbed empty |
| `@stylistic/list-style` | Object literals, type literals and interfaces with two or more members get one member per line, with a line break after `{` and before `}`; a one-member object may stay inline or be broken (`singleLine.maxItems: 1`). Destructuring, imports, exports, enums, arrays, call arguments, parameters and type parameters are `off`. It replaces the deprecated `object-curly-newline` and `object-property-newline`. The `customize` preset of `@stylistic` turns `list-style` on with its defaults, so the fragment has to come after it: it is spread last |
| `vue/html-self-closing` | `html.void: 'always'` |
| `vue/attributes-order` | `v-if`, `v-else-if` and `v-else` last, so after the events; every other group in any order. The rule's `CONDITIONALS` group also holds `v-show` and `v-cloak`, so they go last too |
| `typeAware` | `@typescript-eslint/prefer-nullish-coalescing`, and `@typescript-eslint/naming-convention` with `types`: UPPER_SNAKE for module-level `const` booleans, numbers and strings |

Not expressible with stock rules, so it stays in the `write-code` skill (vue.md): "when attributes break onto several lines, `class` stays on the tag's opening line".
