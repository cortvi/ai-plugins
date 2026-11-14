# SCSS

- Global styles: `assets/scss/app/` (partials, entry `index.scss` imported by `app.vue`). Component styles: `assets/scss/components/<same path as the component>.scss`, imported from the component. Page styles: `assets/scss/pages/<page>.scss`.
- Single quotes in `@use` and `@import`.
- Braces: the opening brace goes on its own line (Allman), except when the block's body is exactly one line: then the rule stays in one line. Media queries, including breakpoint mixin calls, always keep the opening brace on the same line. ESLint can't check SCSS: this is on you.

```scss
.one-line { opacity: 0; }
.several-lines
{
  opacity: 0;
  translate: 0 8px;
  @include breakpoint(md) {
    translate: 0 8rem;
  }
  .one-line { opacity: 0; }
}
```

- Component root class is `c-<group>-<name>` (`c-layout-loader`); page root is `p-<page>` (`p-home`). Nest all rules under that root.
- Children use short unprefixed classes with direct-child selectors (`>.line`, `>.thumbnail`); states always use the `is-` prefix (`is-visible`, `is-loaded`).
- Global state classes live on `<html>` and are read as `html.is-modal-open &`.
- Tokens are CSS custom properties. Send script values in with `v-bind` to a local property.
- Width breakpoints and type styles come from the project's SCSS mixins: no raw `@media`, no raw breakpoint values. Height breakpoints are allowed only to fix vertical overflow on `100vh` elements.
- Sizes: mobile is always `px`. Desktop is always `rem`, except text of 16px and under and the margins, paddings, borders and the like around that text, which stay `px`. Desktop `rem` follows the project's root font-size scaling.
- Mobile viewport units: use `vh` over `dvh` when the value changes layout, because `dvh` makes the page jump as the address bar shows and hides. `vh` equals `lvh`, which overshoots while the address bar is visible: flag a section with elements at its very bottom that must stay visible for human visual review.
- Declarations come before nested rules.
