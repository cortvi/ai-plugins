# SCSS

- Global styles: `assets/scss/app/` (partials, entry `index.scss` imported by `app.vue`). Component styles: `assets/scss/components/<same path as the component>.scss`. Page styles: `assets/scss/pages/<page>.scss` (`pages/error.scss` for `error.vue`). Layout styles: `assets/scss/layout/<layout>.scss`. Each is imported on the first line of the component's `<script lang="ts" setup>`.
- A stylesheet is inlined in the server HTML only when the project's `features.inlineStyles` predicate in `nuxt.config.ts` accepts the id of the `.vue` file that imports it, never the `.scss` path. The boilerplate's checks `hero`, `/layout/` (components such as `components/layout/loader.vue`), `/layouts/` (`app/layouts/default.vue`), `/button/`, `/reveal/` and `media-asset`: a component whose styles must be inlined needs a path that matches, or an entry in the predicate.
- Desktop first: base styles are desktop, and mobile goes in the `breakpoint` mixin.
- Braces: the opening brace goes on its own line (Allman), except when the block's body is exactly one line: then the rule stays in one line. Media queries, including breakpoint mixin calls, always keep the opening brace on the same line. No linter checks SCSS braces.

```scss
.c-section-intro
{
  >.one-line { opacity: 0; }
  >.several-lines
  {
    opacity: 0;
    translate: 0 8rem;
    @include fx.breakpoint {
      translate: 0 8px;
    }
    >.one-line { opacity: 0; }
  }
}
```

- Component root class is `c-` plus the component's path under `components/`, dashed (`components/page/explore/grid.vue` is `c-page-explore-grid`); page root is `p-<page>` (`p-home`). Nest all rules under that root.
- Children use short unprefixed classes with direct-child selectors (`>.line`, `>.thumbnail`); states always use the `is-` prefix (`is-visible`, `is-loaded`).
- Global state classes live on `<html>` and are read as `html.is-modal-open &`; the boilerplate's layout sets them from `useSiteState()`.
- Tokens are CSS custom properties. Script values reach CSS only through the component's one `<style>` block, which binds CSS variables with `v-bind()` inside the component's root class and holds nothing else: `<style>.c-layout-loader { --duration: v-bind(duration); }</style>` (`components/layout/loader.vue`). ESLint fails a `<style>` with `lang`, `scoped` or `module` (`vue/block-lang` and `vue/enforce-style-attribute` in the boilerplate's `packages/linting-config/eslint.mjs`); what a plain block holds is reviewed by hand.
- Width breakpoints and type styles come from the project's SCSS mixins (below): no raw `@media` (the linter bans it), no raw breakpoint values. Height breakpoints are allowed only to fix vertical overflow on `100vh` elements, with a disable comment that states why: `// stylelint-disable-next-line at-rule-disallowed-list -- Height query: no vertical space`.
- Sizes: desktop is the base and is written in `rem`; mobile (inside the `breakpoint` mixin) is always `px`. The root font-size is scaled so 1rem is one design pixel (the boilerplate's `assets/scss/app/index.scss`). On desktop, text of 16px and under and the margins, paddings, borders and the like around that text stay `px`.
- The fixed header or navbar stays `px` at every width, desktop included, and so does the `var(--header-height, ...)` fallback that mirrors it. `blur()`, `perspective` and similar effect values are never scaled: always `px`, in SCSS and in GSAP.
- CSS transitions and keyframes don't animate layout properties unless a comment next to them says why (gsap.md).
- Mobile viewport units: use `vh` over `dvh` when the value changes layout, because `dvh` makes the page jump as the address bar shows and hides. `vh` equals `lvh`, which overshoots while the address bar is visible: flag a section with elements at its very bottom that must stay visible for human visual review.
- Lines are at most 95 characters (the linter reports it and can't fix it): wrap a long selector at a `>` combinator or a comma. A disable comment is a line too: keep its reason short, or explain in a plain comment above it.
- Block order is enforced, not fixed: write declarations first, then block at-rules (`@include fx.breakpoint { ... }`), then nested rules.
- Blockless `@include`s (`fx.cover-parent`, `typo.*`) go first in the block, after any custom properties, and the declarations after them override what they set. The linter enforces it but doesn't fix it: move them by hand.
- No `overflow-x` or `overflow-y`, and `overflow` takes a single value: the linter bans both.
- Read the project's reset stylesheet first (the boilerplate's is `assets/scss/app/_reset.scss`) and never restate what it already sets.
- Spacing must hold when an element is conditionally rendered (`v-if`) or hidden: its neighbours must neither collide nor double up. Use spacing that doesn't depend on the element existing: `gap` on the parent (flex or grid), or margins on the element itself.

## Mixins

The boilerplate's `fx` mixins (`assets/scss/app/_fx.scss`) and `typo` styles are injected into every SCSS file, so no `@use` is needed. Another project may have different ones: read its own and keep the conventions in this file.

- `fx.screen-height`: sets `height: calc(var(--vh, 1vh) * 100)`, then `height: 100dvh` (`--vh`, set by `useViewport()`, is the fallback). Use it only for fullscreen elements outside the layout, such as modals and overlays, not for page sections.
- `fx.cover-parent($position: absolute)`: sets `width` and `height` to 100%, `top` and `left` to 0 and `position`. Use it to fill the parent (media, overlays); the parent must be positioned.
- `fx.clip-path($type: 'on')`: a full-box `polygon()` clip for `'on'`, collapsed to one edge for `'off-top'`, `'off-right'`, `'off-left'` and `'off-bottom'`. Use it for clip reveals: the polygons have the same points, so they animate into each other.
- `fx.font($size, $line-height: false, $spacing: false, $units: 'rem')`: sets `font-size` in `$units`, plus `line-height` (written as given) and `letter-spacing` (`$spacing` is a percentage, written as `em`) when passed. The text styles in `_typo.scss` call it; components include the text style, not `fx.font`.
- `fx.breakpoint($size: 900, $type: 'max')`: wraps its content in `max-width: $size` px (or `min-width` with `'min'`). Without arguments it is the mobile breakpoint: `@include fx.breakpoint { ... }`.
- `fx.screen-md` and `fx.screen-lg`: `min-width` 901px and 1441px. Use them for rules that apply only from that width up; desktop first (`fx.breakpoint`) is preferred.
- `fx.reduced-motion`: wraps its content in `prefers-reduced-motion: reduce`. Use it to turn off transitions, smooth scrolling and the like.
- `fx.hover-motion`: wraps its content in `(hover: hover)` and `prefers-reduced-motion: no-preference`. Use it for hover animations.
- `fx.fine-pointer`: wraps its content in `(hover: hover)` and `(pointer: fine)`. Use it for mouse-only styles, such as a `grab` cursor.
- `fx.visually-hidden`: hides an element visually and keeps it available to screen readers (accessibility.md). The global `.visually-hidden` class uses it.
- `fx.focus-ring($offset: 2px, $color: currentColor)`: sets a 1px solid `$color` outline with `$offset` as its `outline-offset`. Use it in `:focus-visible` rules instead of writing the outline by hand.
- `fx.no-scrollbar`: hides the scrollbar in every browser and keeps the element scrollable. Use it on scrolling containers such as carousels.
- `fx.smooth-scroll`: sets `scroll-behavior: smooth`, and `auto` with reduced motion. Use it on scrolling containers that scroll by button or script, such as carousels.

## Type styles

`assets/scss/app/_typo.scss` holds the font families and the text styles as mixins. Each text style calls `fx.font` with the design's values and takes `$units` (default `'rem'`), so mobile includes it with `'px'`: `@include typo.h1('px')`.
