---
name: write-code
description: Code style guide (file structure, naming, TypeScript types, composables, utils, comments, tests, i18n, server routes). Topic files cover Vue SFCs, SCSS, GSAP and accessibility. Apply when writing or reviewing web code.
user-invocable: false
---

# Write code

Paths are relative to the Nuxt app directory. Run the app's `lint:fix` script after editing; in a monorepo, `pnpm --filter <app> lint:fix`.

## Read when relevant

- Writing or editing a `.vue` file: [vue.md](${CLAUDE_SKILL_DIR}/vue.md)
- Writing or editing SCSS, or a component's or page's styles: [scss.md](${CLAUDE_SKILL_DIR}/scss.md)
- Animating with GSAP or ScrollTrigger, or touching `plugins/gsap.client.ts`: [gsap.md](${CLAUDE_SKILL_DIR}/gsap.md)
- Writing markup, forms, interactive components or anything users navigate: [accessibility.md](${CLAUDE_SKILL_DIR}/accessibility.md)

## Always

- Prefer Nuxt-native features, official docs and existing libraries over custom code.
- Delete code the task itself left dead; write a helper only when it is needed now. Refactors are separate tasks.
- Module-level constant literals (values, not functions) are UPPER_SNAKE_CASE; comment the units when they aren't obvious.
- Use `??` for nullish fallbacks; use `||` only when any falsy value should fall back.
- No commented-out code, unless the developer manually did it.
- Visual effects never respond to window resizing: no `resize` listeners or re-layout for effects.
- Dev-only toggles come from `import.meta.dev` or env vars.

## Escalate in your report

Never invent these. Stop and report them to Conductor instead, saying what is missing:

- Copy: any text users read (labels, headings, alt text, error messages).
- Decisions: anything the brief doesn't settle (behaviour, architecture, dependencies, URLs, tracking).
- Data shapes: fields, payloads or types of CMS or external data that no brief, schema or existing code defines.

## Structure and naming

- Files and folders are kebab-case, one concern per file (`composables/site-state.ts`).
- Components live in `components/<group>/<name>.vue`; the group is the name prefix (`reveal/text-lines.vue` is `<RevealTextLines>`). Global components used across the whole site sit flat in `components/` (`media-asset.vue` is `<MediaAsset>`).
- Client-only plugins are `plugins/<name>.client.ts`; global middleware is `middleware/NN.<name>.global.ts` (`01.page-transition.global.ts`).
- Area-specific types live in `types/<area>/<name>.ts`; global types may sit flat in `types/` (`seo.ts`, `sanity.ts`).
- Import app files with `~/`, same-folder siblings with `./`.
- Named exports only; default exports only where Nuxt requires them (plugins, middleware, `nuxt.config.ts`).
- Booleans start with `is`/`has` (`isOpen`, `hasScroll`).

## Composables

- `composables/<name>.ts` exports `use<Name>` as an arrow const; closely related hooks share the file.
- Return an object of refs, computeds and functions; a single-state composable returns that ref.
- Shared state is `useState('kebab-key', () => initial)`, never a module-level `ref`, so SSR doesn't leak state between requests. Module-level constants are only for keys.

An excerpt of `composables/site-state.ts` (the real file has more flags). Extend it, don't replace it.

```ts
/**
 * Shared state of the site.
 * @returns The state flags and `hasScroll`, derived from them.
 */
export const useSiteState = () =>
{
  const isLoading = useState('is-loading', () => true);
  const isMenuOpen = useState('is-menu-open', () => false);
  const isModalOpen = useState('is-modal-open', () => false);

  const hasScroll = computed(() =>
    !isLoading.value &&
    !isMenuOpen.value &&
    !isModalOpen.value
  );


  return {
    isLoading,
    isMenuOpen,
    isModalOpen,
    hasScroll,
  };
};
```

- Derive values with `computed` inside the composable.
- Access shared state through composables, never global variables. This includes `window` properties: wrap the ones you need in a composable (like `useViewport()`) instead of reading `window` directly.
- Browser APIs (`window`, `document`, DOM, etc) only in `onMounted`, behind `import.meta.client`, or in `*.client.ts`; a composable that wraps them follows the same rule.
- Accept `MaybeRefOrGetter<T>` and unwrap with `toValue`.
- Type an options object inline with `/** */` on non-obvious options.
- Whatever a composable creates (timers, listeners, tweens), it removes in `onUnmounted`.

## Utils

- `utils/<domain>.ts`, flat, one domain per file; named exports, written as arrow-function consts.
- Prefixes: `isX` predicates, `toX` converters, `composeX` builders of app data.
- Keep them pure; if one needs the Nuxt context (`useRuntimeConfig()`), say so in its JSDoc.
- Third-party-specific code gets its own file.

## Types

- `type` aliases only, no `interface` or `enum`; string unions instead (`fit?: 'crop' | 'fill' | 'scale'`).
- PascalCase names, kebab-case files. Generated type files are never edited.
- Optional fields from external data are `?: T | null`.
- No non-null assertions (`!`) on CMS data: validate required CMS data after fetch instead of asserting it.
- Model variants as a union discriminated by `type`.
- `/** */` on members whose why or units aren't obvious.

## Comments

- Comments hold the why for agents and future maintainers: constraints, workarounds, gotchas.
- Exported functions, composables and utils get a JSDoc description. The linter checks that the JSDoc and its `@param` and `@returns` tags exist, not that they say anything useful.
- Line comments don't narrate the code: they introduce the block below and end with a colon, `// Default state:`, `// When lines are present:`.
- Open decisions are `/* TODO: <Action> */`.

## Tests

- Tests are documentation: they test logic and read like a spec, with `describe` blocks grouped and named by behaviour (e.g. `it('uses siteName when no title is set')`). A test must fail when behaviour breaks and survive a refactor; coverage numbers are not a goal.
- Use Vitest with `@nuxt/test-utils`. Components only if they hold logic.

## i18n

- Locale messages live in the project's `i18n/locales/`, outside the app directory.
- vue-i18n: a literal `|` in a message is the plural separator; write it as `{'|'}` (common in page title formats).

## Server routes

- Server routes validate input, return a specific status code for each failure (not a generic 500) and read secrets from `runtimeConfig`.
