# SCSS

- Global styles: `assets/scss/app/` (partials, entry `index.scss` imported by `app.vue`). Component styles: `assets/scss/components/<same path as the component>.scss`, imported from the component. Page styles: `assets/scss/pages/<page>.scss`.
- Modules use `@use` and `@forward`, with single quotes.
- Desktop first: base styles are desktop, and mobile goes in the `breakpoint` mixin.
- Braces: the opening brace goes on its own line (Allman), except when the block's body is exactly one line: then the rule stays in one line. Media queries, including breakpoint mixin calls, always keep the opening brace on the same line. ESLint can't check SCSS: this is on you.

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

- Component root class is `c-<group>-<name>` (`c-layout-loader`); page root is `p-<page>` (`p-home`). Nest all rules under that root.
- Children use short unprefixed classes with direct-child selectors (`>.line`, `>.thumbnail`); states always use the `is-` prefix (`is-visible`, `is-loaded`).
- Global state classes live on `<html>` and are read as `html.is-modal-open &`.
- Tokens are CSS custom properties. Script values reach CSS only through the component's one `<style>` block, which binds CSS variables with `v-bind()` inside the component's root class and holds nothing else: `<style>.c-layout-loader { --progress: v-bind(progress); }</style>`. All other styles stay here.
- Width breakpoints and type styles come from the project's SCSS mixins (below): no raw `@media`, no raw breakpoint values. Height breakpoints are allowed only to fix vertical overflow on `100vh` elements.
- Sizes: desktop is the base and is written in `rem`; mobile (inside the `breakpoint` mixin) is always `px`. 1rem equals 1px of the design: the root font-size is scaled so one rem is one design pixel. On desktop, text of 16px and under and the margins, paddings, borders and the like around that text stay `px`.
- Mobile viewport units: use `vh` over `dvh` when the value changes layout, because `dvh` makes the page jump as the address bar shows and hides. `vh` equals `lvh`, which overshoots while the address bar is visible: flag a section with elements at its very bottom that must stay visible for human visual review.
- Declarations come before nested rules.
- Spacing must hold when an element is conditionally rendered (`v-if`) or hidden: its neighbours must neither collide nor double up. Use spacing that doesn't depend on the element existing: `gap` on the parent (flex or grid), or margins on the element itself. Avoid margins on a sibling that exist only because of another sibling.

```scss
.c-section-intro
{
  display: flex;
  flex-direction: column;
  gap: 16px;
}
```

## Mixins

From `assets/scss/app/_fx.scss`. The `fx` and `typo` modules are injected into every SCSS file through `additionalData` in `nuxt.config.ts`, so component SCSS needs no `@use`: mixins are called as `@include fx.<mixin>` and `@include typo.<style>`.

- `fx.screen-height`: sets `height: calc(var(--vh, 1vh) * 100)`, then `height: 100dvh` (`--vh`, set by `useViewport()`, is the fallback). Use it only for fullscreen elements outside the layout, such as modals and overlays, not for page sections.
- `fx.cover-parent($position: absolute)`: sets `width` and `height` to 100%, `top` and `left` to 0 and `position`. Use it to fill the parent (media, overlays); the parent must be positioned.
- `fx.clip-path($type: 'on')`: a full-box `polygon()` clip for `'on'`, collapsed to one edge for `'off-top'`, `'off-right'`, `'off-left'` and `'off-bottom'`. Use it for clip reveals: the polygons have the same points, so they animate into each other.
- `fx.font($size, $line-height: false, $spacing: false, $units: 'rem')`: sets `font-size` in `$units`, plus `line-height` (written as given) and `letter-spacing` (`$spacing` is a percentage, written as `em`) when passed. The text styles in `_typo.scss` call it; components include the text style, not `fx.font`.
- `fx.breakpoint($size: 900, $type: 'max')`: wraps its content in `max-width: $size` px (or `min-width` with `'min'`). Without arguments it is the mobile breakpoint: `@include fx.breakpoint { ... }`.
- `fx.screen-md` and `fx.screen-lg`: `min-width` 901px and 1441px. Use them for rules that apply only from that width up. They are sometimes useful, but desktop first (`fx.breakpoint`) is preferred.
- `fx.visually-hidden`: hides an element visually and keeps it available to screen readers (accessibility.md). The global `.visually-hidden` class uses it.
- `fx.no-scrollbar`: hides the scrollbar in every browser and keeps the element scrollable. Use it on scrolling containers such as carousels.

## Type styles

`assets/scss/app/_typo.scss` holds the font families and the text styles as mixins. Each text style calls `fx.font` with the design's values and takes `$units` (default `'rem'`), so mobile includes it with `'px'`: `@include typo.h1('px')`.
