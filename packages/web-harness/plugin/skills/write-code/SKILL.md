---
name: write-code
description: Code style guide (file structure, naming, TypeScript types, composables, utils, comments, tests, i18n, server routes). Topic files cover Vue SFCs, SCSS, GSAP and accessibility. Apply when writing or reviewing web code.
user-invocable: false
---

# Write code

Paths are relative to the Nuxt app directory.

This harness was designed with the developer's [nuxt-sanity-monorepo-boilerplate](https://github.com/cortvi/nuxt-sanity-monorepo-boilerplate) in mind, but it can be used without it. The composables, utils, mixins and files named here (`useGsap`, `fx`/`typo`, ...) are defined there: look them up in the repo when the project doesn't have them, and use the project's equivalent when it does.

## Read when relevant

- Writing or editing a `.vue` file: [vue.md](${CLAUDE_SKILL_DIR}/vue.md)
- Writing or editing SCSS, or a component's or page's styles: [scss.md](${CLAUDE_SKILL_DIR}/scss.md)
- Animating with GSAP or ScrollTrigger, or touching `plugins/gsap.client.ts`: [gsap.md](${CLAUDE_SKILL_DIR}/gsap.md)
- Writing markup, forms, interactive components or anything users navigate: [accessibility.md](${CLAUDE_SKILL_DIR}/accessibility.md)

## Always

- Prefer Nuxt-native features, official docs and existing libraries over custom code.
- Delete code the task itself left dead; write a helper only when it is needed now. Refactors are separate tasks.
- Module-level constant literals (values, not functions) are UPPER_SNAKE_CASE; comment the units when they aren't obvious. Animation values are the exception: they go in `ANIM_PROPS`, next to the tween (gsap.md).
- Use `??` for nullish fallbacks.
- No commented-out code, unless the developer manually did it.
- Visual effects never respond to window resizing: no `resize` listeners or re-layout for effects.
- Dev-only toggles come from `import.meta.dev` or env vars.
- Reduced motion is supported by default: `fx.reduced-motion` and `fx.hover-motion` in SCSS (scss.md), `useReducedMotion()` (`composables/reduced-motion.ts`) in script. It is read once: effects don't respond to a preference change.
- When the task renames or reshapes a concept, rename it everywhere it appears, and keep one data model instead of parallel copies.

## Escalate in your report

Never invent these. Stop and return `Blocked:` instead, saying what is missing:

- Copy: any text users read (labels, headings, alt text, error messages).
- Decisions: what the brief doesn't settle on the topics a human decides (behaviour, software architecture, dependencies, public URLs, tracking, data). Code-level choices within the brief (naming, helpers, file layout) stand as yours: list them in your report.
- Data shapes: fields, payloads or types of CMS or external data that no brief, schema or existing code defines.

## Structure and naming

- Files and folders are kebab-case (`composables/site-state.ts`).
- Components live in `components/<group>/<name>.vue`; the folder path is the name prefix (`reveal/text-lines.vue` is `<RevealTextLines>`). Global components used across the whole site sit flat in `components/` (`media-asset.vue` is `<MediaAsset>`).
- Client-only plugins are `plugins/<name>.client.ts` (`.client` is for plugins and composables, never components: vue.md, Client-only content); global middleware is `middleware/NN.<name>.global.ts` (`01.page-transition.global.ts`).
- Area-specific types live in `types/<area>/<name>.ts`; global types may sit flat in `types/` (`seo.ts`); Sanity types come from the `@repo/sanity` package.
- Import app files with `~/`, same-folder siblings with `./`.
- Named exports only; default exports only where Nuxt requires them (plugins, middleware, `nuxt.config.ts`).
- Booleans start with `is`/`has`/`can`, parameters, options and props included (`isForced`, `isRecreatedOnReveal`).

## Atomization

Atomization is the default: one concern per file, so diffs stay readable and agents load only the part they need. Judge by concern, not by line count, and not one function per file: a file should read at a glance.

- Split a file in the change that makes it hold a second concern: a page or component into child components, its stateful logic into a composable, pure helpers into `utils/<domain>.ts`, static data (option lists, long maps) into its own module. A component's styles follow its split: each child gets its own stylesheet (scss.md).
- Any other module that grows past one concern becomes a folder of modules: an entry file plus one module per concern.
- Reuse before extracting: extend an existing component, composable or util that does the job instead of adding a near copy.
- Don't split what has one reason to change: a helper only its caller uses stays beside it.
- A file that already held several concerns before the task isn't split in it: that is a refactor, its own task. Name the file in your report.
- Tests are one file per `describe` (or group): see Tests.

## Composables

- `composables/<name>.ts` exports `use<Name>` as an arrow const; closely related hooks share the file.
- Return an object of refs, computeds and functions; a single-state composable returns that ref.
- Shared state is `useState('kebab-key', () => initial)`, never a module-level `ref`: at module level a composable holds only constants, such as the key.

An excerpt of the boilerplate's `composables/site-state.ts`. A project that has it extends it, never replaces it.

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

The boilerplate's file has more flags: `isNavigating`, `isRevealed` (reveal animations may play), `isRefreshingGsap`.

Rules for every composable:

- Access shared state through composables, never global variables. This includes `window` properties: wrap the ones you need in a composable. The boilerplate's is `useViewport()`: viewport size and breakpoint helpers (`select`, `isThin`, `isShort`, `remToPx`); client-only, so read it in `onMounted` or client callbacks; it sets `--vh` on `<html>`.
- Browser APIs (`window`, `document`, DOM, etc) only in `onMounted`, behind `import.meta.client`, or in `*.client.ts`.
- Accept `MaybeRefOrGetter<T>` and unwrap with `toValue`.
- Type an options object inline with `/** */` on non-obvious options.
- Whatever a composable creates (timers, listeners, tweens), it removes in `onUnmounted`.

## Utils

- `utils/<domain>.ts`, flat, one domain per file; named exports, written as arrow-function consts.
- Prefixes: `isX` predicates, `toX` converters, `getX` derivers or lookups of a value, `composeX` builders of app data, `fetchX` async remote data.
- Keep them pure; if one needs the Nuxt context (`useRuntimeConfig()`), say so in its JSDoc.
- Third-party-specific code gets its own file.

## Types

- `type` aliases only, no `interface` or `enum`; string unions instead (`fit?: 'crop' | 'fill' | 'scale'`).
- PascalCase names, kebab-case files. Generated files are never edited by hand (the boilerplate's `apps/cms/schema.json` and `packages/sanity/types.ts`): change the schema or query and run `pnpm typegen`.
- Optional fields from external data are `?: T | null`: the CMS returns `null` for an empty field, so `?: T` alone is wrong.
- No non-null assertions (`!`) on CMS data: validate required CMS data after fetch.
- No `as` casts to silence a type error: fix the type, because a cast hides real bugs.
- Model variants as a union discriminated by `type`.
- `/** */` on members whose why or units aren't obvious.

## CMS schema

- Every data type editors meet (documents, objects, and each type an array holds) has an icon or an emoji, and a preview with media and a title, plus a description when it helps tell items apart: editors tell types and items apart in lists, insert menus and previews. The media is the type's main image when it has one, with an image-off icon while it is empty, so editors spot a missing image; the type's icon otherwise.
- In Sanity the icon is the `icon` of each `defineType`, of each `defineArrayMember` (inline members and those that only name a type alike), and of each structure list item (`.icon()`). Icons come from `@sanity/icons` (`import { HomeIcon } from '@sanity/icons/Home'`); an emoji is `icon: () => '🧱'`.
- The preview is `preview`: `select` the fields, and `prepare` returns `title`, `media` and, when useful, the description as `subtitle`. Without an image the type's `icon` is the media already; with one, select it as `media` and return `media: media ?? ImageRemoveIcon` (`@sanity/icons/ImageRemove`).
- A required image or file is `rule.required().assetRequired()`: `required()` alone accepts an image or file object with no asset (one that only holds its alt text, say).
- An object field is `rule.required()` unless all its fields are optional: Sanity validates an object's fields only once it has a value or is required itself, so an empty object that isn't required publishes with its required fields unset.
- A required field with a dynamic `hidden` skips its rules while it is hidden: `validation: (rule, context) => (context?.hidden ? rule.skip() : rule.required())`. Sanity validates hidden fields too, so a hidden required field blocks publishing with an error editors can't see. `context.hidden` follows the field's `hidden` and its ancestors', so the condition is written once.

## Comments

- Comments hold the why for agents and future maintainers: constraints, workarounds, gotchas.
- Exported functions, composables and utils get a JSDoc description. The linter checks that the JSDoc and its `@param` and `@returns` tags exist, not that they say anything useful.
- Line comments don't narrate the code: they introduce the block below and end with a colon, `// Default state:`, `// When lines are present:`.
- Open decisions are `/* TODO: <Action> */`. Each one is an open question: list every TODO you add in your report, so Conductor records it.

## Tests

- Tests are documentation: they test logic and read like a spec, with `describe` blocks grouped and named by behaviour (e.g. `it('uses siteName when no title is set')`). Each `describe` (or group) is its own test file, in a folder named after what it tests (`tests/nuxt/utils/format-date/`); fixtures shared by the folder go in a non-test module beside them.
- Use Vitest with `@nuxt/test-utils`. Components only if they hold logic.
- Each test file starts with a `/** */` comment: why the file exists and what is left out on purpose. Keep it current when you add, change or remove tests. A gap worth covering later is an `it.todo('…')`, not a comment or a skipped test.
- Unit tests (the `test` script) cover pure logic and run in plain Node: no Nuxt, CMS or network. Stub the Nuxt auto-imports the code under test uses. They mirror `app/`, in a folder the app's typecheck includes (the boilerplate's `tests/nuxt/`). Shared helpers sit in `tests/utils/`.
- e2e tests (the `test:e2e` script, a separate Vitest project in `tests/e2e/`) cover what a unit test can't see: the server-rendered HTML (head tags, redirects, routes) and real browser flows. They build the app and read the same env vars it does (`.env` where it exists, set in the environment in CI), so they are slow: they run before a PR, not on every task. For server HTML, `setup` and `$fetch` from `@nuxt/test-utils/e2e` are enough; use Playwright only for a flow that needs a real browser.
- In e2e tests, derive expected values from the same source the app uses (the locale list, say) instead of copying them, and leave CMS copy out: it changes without code changing.
- Document how to run the tests, and their helpers, in the project's tests README; update it when they change.

## i18n

- Locale messages live in the project's `i18n/locales/`, outside the app directory.
- In `<script setup>`, `@nuxtjs/i18n` auto-imports `$t`, `$rt`, `$d`, `$n` and the like: use them. Call `useI18n()` only for what it uniquely provides (`locale`, `setLocale`) or when you need those objects out of the component setup script.
- vue-i18n: a literal `|` in a message is the plural separator; write it as `{'|'}` (common in page title formats).

## Images

Applies to any source that transforms images on request (Sanity's image CDN, DatoCMS/Imgix, and the like). The project's media component may already build the sources; feed it the sizes.

- Never request the original upload: request each image at the size it has in the design.
- Responsive: one source per breakpoint, each at the element's design size at that breakpoint. The boilerplate's media component takes a mobile-first `responsive` prop: `default` is the size up to the smallest `sizes` key (the mobile design size, and the `<img>` fallback), and `sizes[<n>]` is the size when the window is wider than `n`px. Give only `default` when every breakpoint is equal. Never add breakpoints the layout doesn't have. Unless `strict` is set, it also adds scaled-up sources for screens wider than 1599px and 1999px.
- An element whose size is animated is requested at the biggest size it reaches at each breakpoint.
- Full-screen images (or ones that grow to full screen) use the design's reference height at every breakpoint, since the real viewport height varies; the width follows the design width.
- When the element crops the image, request both width and height so the CDN crops it (Sanity respects the image's crop and hotspot).
- SVGs are served as they are, never transformed.
- Images load lazy by default (`loading="lazy"`); the ones in the first viewport (a hero, the first slide) are eager. A lazy image never loads inside `display: none`, so never hide an image that hasn't loaded with it: use `visibility`.

## Server routes

- Server routes validate input, read secrets from `runtimeConfig`.
