---

## name: web-style

description: Code style guide (file structure, naming, TypeScript types, composables, utils, comments, tests, accessibility). Topic files cover Vue SFCs, SCSS, GSAP, i18n and server routes. Apply when writing or reviewing Nuxt web code.  
user-invocable: false

# Web style

Paths are relative to the Nuxt app directory. Run the `lint:fix` script after editing.

## Always

- Prefer Nuxt-native features, official docs and existing libraries over custom code.
- Delete dead code; write a helper only when it is needed now. Refactors are separate tasks.
- Constant literals (values, not functions) are UPPER_SNAKE_CASE; comment the units when they aren't obvious.
- Use `??` for nullish fallbacks; use `||` only when any falsy value should fall back.
- No commented-out code, unless the developer manually did it.
- Visual effects never respond to window resizing: no `resize` listeners or re-layout for effects.
- Dev-only toggles come from `import.meta.dev` or env vars.

## Structure and naming

- Files and folders are kebab-case, one concern per file (`composables/site-state.ts`).
- Components live in `components/<group>/<name>.vue`; the group is the name prefix (`reveal/text-lines.vue` is `<RevealTextLines>`).
- Client-only plugins are `plugins/<name>.client.ts`; global middleware is `middleware/NN.<name>.global.ts` (`01.page-transition.global.ts`).
- Types live in `types/<area>/<name>.ts`.
- Import app files with `~/`, same-folder siblings with `./`.
- Named exports only; default exports only where Nuxt requires them (plugins, middleware, `nuxt.config.ts`).
- Booleans start with `is`/`has` (`isOpen`, `hasScroll`).

## Composables

- `composables/<name>.ts` exports `use<Name>` as an arrow const; closely related hooks share the file.
- Return an object of refs, computeds and functions; a single-state composable returns that ref.
- Shared state is `useState('kebab-key', () => initial)`, never a module-level `ref`, so SSR doesn't leak state between requests. Module-level constants are only for keys.

```ts
export const useMenuState = () =>
{
  const isOpen = useState('menu-is-open', () => false);

  const label = computed(() => (isOpen.value ? 'Close' : 'Open'));


  return { isOpen, label };
};
```

- Derive values with `computed` inside the composable.
- Browser APIs (`window`, `document`, DOM, etc) only in `onMounted`, behind `import.meta.client`, or in `*.client.ts`.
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

- Comments hold the why for agents and future maintainers: constraints, workarounds, gotchas. Don't narrate what the code does.
- Exported functions, composables and utils get a JSDoc description. The linter checks that the JSDoc and its `@param` and `@returns` tags exist, not that they say anything useful.
- Line comments label the block below and end with a colon: `// Default state:`, `// When lines are present:`.
- Open decisions are `/* TODO: <Action> */`.

## Tests

- Tests are documentation: they test logic and read like a spec, with `describe` blocks grouped and named by behaviour (e.g. `it('uses siteName when no title is set')`). A test must fail when behaviour breaks and survive a refactor; coverage numbers are not a goal.
- Use Vitest with `@nuxt/test-utils`. Components only if they hold logic.

## Read when relevant

- Writing or editing a `.vue` file: [vue.md](vue.md)
- Writing or editing SCSS, or a component's or page's styles: [scss.md](scss.md)
- Animating with GSAP or ScrollTrigger, or touching `plugins/gsap.client.ts`: [gsap.md](gsap.md)
- Adding or changing locale messages, or anything using vue-i18n: [i18n.md](i18n.md)
- Writing or editing a server route: [server.md](server.md)
