# Stylelint files

What `/init-harness` adds for CSS and SCSS: only the rules in the table below, no standard config, and the only stylistic rules are the quotes and the line length, so the developer's SCSS brace style is never fought.

| File | What it is |
|---|---|
| `stylelint.config.mjs` | The whole config: the plugins (`stylelint-order`, `stylelint-scss`, `@stylistic/stylelint-plugin`), `postcss-scss` for `.scss` and `postcss-html` for `.vue` (its `<style>` blocks, plain or `lang="scss"`), the rules, the two disable-comment reports, an override for `_fx.scss`, and `ignoreFiles` for `.nuxt`, `.output`, `.sanity` and `dist`. The plugins and syntaxes are imported, not named as strings: Stylelint resolves a name from the config file it loads, so under pnpm a config that is re-exported from another package (below) would not find them |

## How `/init-harness` merges it

1. Install, with `--ignore-scripts`: `stylelint`, `stylelint-order`, `stylelint-scss`, `@stylistic/stylelint-plugin`, `postcss-scss` and `postcss-html`. In a monorepo with a shared lint-config package, all but `stylelint` are that package's `dependencies` and `stylelint` is its `peerDependencies` (`^18.0.0`, like `eslint`); each package with styles depends on the lint-config package and on `stylelint` itself (the CLI binary). Otherwise they are devDependencies of the linted app. Stylelint must be 18 (it needs Node 22.22 or 24.15 and up), `@stylistic/stylelint-plugin` 6 (it needs Stylelint 18), and the other packages a version that supports Stylelint 18.
2. Place `stylelint.config.mjs`. Monorepo with a shared lint-config package: copy it into that package as `stylelint.mjs`, export it (`"./stylelint": "./stylelint.mjs"`, next to the ESLint export), and give every package with SCSS or Vue styles a `stylelint.config.mjs` that re-exports it: `import baseConfig from '<lint-config package>/stylelint'; export default baseConfig;`. Otherwise: copy it next to the `eslint.config.mjs` of the linted app. If the project already has a Stylelint config, add the plugins, the `overrides`, `ignoreFiles`, the two `report*` options and the rules to it instead. The `_fx.scss` override only applies where the project has that file.
3. Chain Stylelint into the `lint` and `lint:fix` scripts of every package it applies to, keeping what they run: `eslint . && stylelint "**/*.{scss,vue}"` and `eslint . --fix && stylelint "**/*.{scss,vue}" --fix` (a package with no `.vue` files: `"**/*.scss"`). The CI workflow and the root `turbo run lint` already call `lint`, so they need no change.

## Rules

A hit the fixer can't fix (`!important`, raw `@media`, a long line, a two-value `overflow`) is fixed by hand in the code, never by loosening or disabling the rule in the config. Only a necessary hit, where the code is right and the rule can't express it, keeps a disable comment with its reason (below).

| Rule | Notes |
|---|---|
| `at-rule-disallowed-list`: `media`, `import` | Breakpoints go through the `fx` mixins and modules use `@use`/`@forward`. The custom message says which. The file that defines the breakpoints, `assets/scss/app/_fx.scss`, has an `overrides` entry that disallows only `import`, so it may use `@media`. A height query elsewhere needs a disable comment with its reason (below) |
| `reportDescriptionlessDisables`, `reportNeedlessDisables` | Every `stylelint-disable` comment needs a description after `--`, and a disable that suppresses nothing is reported. Both work with `//` comments in `.scss` and in `<style lang="scss">`. Not rules: they are top-level options and give errors named `--report-descriptionless-disables` and `--report-needless-disables` |
| `declaration-no-important` | No `!important` |
| `property-disallowed-list`: `overflow-x`, `overflow-y`; `declaration-property-value-disallowed-list`: `overflow` with two values | `overflow` takes a single value. Not fixable: write `overflow` with one value |
| `selector-class-pattern`, `custom-property-pattern`, `scss/at-mixin-pattern`, `scss/at-function-pattern`, `scss/dollar-variable-pattern`, `scss/percent-placeholder-pattern` | Kebab-case (`/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/`): `c-layout-loader`, `is-visible`, `--the-curve`, `fx.screen-md`. `$variables` are checked where they are declared, not where they are used |
| `@stylistic/string-quotes` and `@stylistic/scss/string-quotes`: `'double'` | Double quotes in `@use`, `url()`, attribute selectors and values (a string that contains a double quote keeps single quotes: `[data-testid$='"].value']`). Fixable. SCSS and CSS only: the TS/JS rule stays single quotes. Both copies are listed because the plugin has one copy per syntax: the plain one reads CSS (a `<style>` block of a `.vue`), the `scss/` one reads SCSS (`.scss` files and `<style lang="scss">`). Without the `scss/` copy the plain one fails on SCSS ("does not read a stylesheet parsed with this syntax") |
| `@stylistic/max-line-length` and `@stylistic/scss/max-line-length`: `95` | Lines are at most 95 characters, the same as ESLint's `@stylistic/max-len`. A URL in `url()` or `@use` is not counted, and a line with no space past its indent is left alone. Two copies for the same reason as the quotes. Not fixable: wrap a selector at a combinator (`>`) or a comma, a value list at a comma. |
| `at-rule-no-unknown` off, `scss/at-rule-no-unknown` on | The core rule doesn't know `@use`, `@include`, `@mixin` or `@if` |
| `scss/no-global-function-names` | `math.percentage()` over `percentage()` |
| `property-no-unknown`, `unit-no-unknown`, `color-no-invalid-hex`, `block-no-empty`, `function-calc-no-unspaced-operator` | |
| `declaration-block-no-duplicate-properties` | With `ignore: ['consecutive-duplicates-with-different-values']`: a fallback written right before the property it backs up (`height: calc(var(--vh, 1vh) * 100); height: 100dvh;`, `content: ''; content: none;`) is allowed; any other duplicate is reported |
| `order/order` | Custom properties, then blockless `@include`s (`@include fx.cover-parent;`, `@include typo.h1;`), then declarations, then block at-rules (`@include fx.breakpoint { ... }`, `@media`, `@if`), then nested rules. The includes come first so the declarations after them override what they set. Other blockless at-rules are not listed, so they are free. `disableFix: true`: the fixer would move an include to the end of the block, past the breakpoint blocks that override it, so violations are reported and fixed by hand. The message still says "potentially fixable" |
| `order/properties-order` | The agreed order in groups (the group name appears in the message); longhands sit with their shorthand, and properties not listed are free (`unspecified: 'ignore'`). Prefixed properties must precede the unprefixed one: the plugin enforces it for every property, listed or not (`-moz-text-size-adjust` before `text-size-adjust`). `clip` sits right before `clip-path`. Two properties beyond the agreed list, so a shorthand is never fixed below its longhands: `font` before `font-family` and `place-self` before `align-self` |

## Disable comments

The reason follows `--`. The one known case is a height query, the only allowed raw `@media` outside `_fx.scss`:

```scss
// stylelint-disable-next-line at-rule-disallowed-list -- Height query: no vertical space
@media (max-height: 600px) { ... }
```

The comment is a line too, so it is held to 95 characters: when the reason does not fit, state it in a plain comment above the disable and keep the one after `--` short (`-- Beats an inline style, see above`).

## Left out

- `no-descending-specificity`: not enabled, because it flags legitimate code: a later nested state rule (`&:has(...) img`) sets other properties than the earlier, more specific one, and a reset restates `button` after a long list. Rules nested under a root class with state classes trigger it by design.
- `scss/function-no-unknown`, `declaration-block-no-duplicate-custom-properties` and the rest of `stylelint-scss`: not in the agreed list.

## What the fixer does

`--fix` fixes the quotes and sorts a block only when it has a property-order violation, and it keeps the code's formatting: braces, indentation, comments and one-line rules stay as written. In a block it sorts:

- Declarations are gathered where the first one stood. Blockless `@include`s sit before them (`order/order` reports them otherwise), so the sorter never moves a declaration across one.
- Properties not listed (`appearance`, `vertical-align`) move after the listed ones.

Both can change the cascade when two rules in the same block set the same property, for example a shorthand that is not listed next to its longhand (logical ones like `padding-inline` are not listed). Read the diff of such a block after `lint:fix`.

Also, `postcss-html` lints a static `style="..."` attribute in a `<template>` like a `<style>` block, and the fix rewrites its spacing (`style=" color: red;top: 0"`).
