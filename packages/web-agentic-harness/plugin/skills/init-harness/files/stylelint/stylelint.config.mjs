// Agreed CSS rules of the harness: property order, a few banned constructs, kebab-case names,
// double quotes, the line length and the correctness rules. No standard or stylistic config.
// The plugins and syntaxes are imported, not named as strings: Stylelint resolves a name from
// the config file that is loaded (the consumer's), and under pnpm only this package has them.
import order from 'stylelint-order';
import scss from 'stylelint-scss';
import stylistic from '@stylistic/stylelint-plugin';
import postcssScss from 'postcss-scss';
import postcssHtml from 'postcss-html';


const kebabCase = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const atRuleMessage = name => name === '@media' ?
  'Unexpected @media: use the fx breakpoint mixins (a height query needs a disable comment with its reason)' :
  'Unexpected @import: use @use or @forward';

export default {
  plugins: [order, scss, stylistic],
  ignoreFiles: ['.nuxt/**', '.output/**', '.sanity/**', 'dist/**'],
  // Every disable comment states why: `// stylelint-disable-next-line <rule> -- <reason>`
  reportDescriptionlessDisables: true,
  reportNeedlessDisables: true,
  overrides: [
    {
      files: ['**/*.scss'],
      customSyntax: postcssScss,
    },
    {
      files: ['**/*.vue'],
      customSyntax: postcssHtml,
    },
    {
      // The file that defines the breakpoints is the one place for a raw `@media`:
      files: ['**/assets/scss/app/_fx.scss'],
      rules: {
        'at-rule-disallowed-list': [['import'], { message: atRuleMessage }],
      },
    },
  ],
  rules: {
    // Banned constructs:
    'at-rule-disallowed-list': [['media', 'import'], { message: atRuleMessage }],
    'declaration-no-important': true,
    // `overflow-x` and `overflow-y` set one axis, and the other one then computes to `auto`
    // when it is `visible`, so an element scrolls where nobody asked. `overflow` takes one
    // value, so both axes are always stated together:
    'property-disallowed-list': [
      ['overflow-x', 'overflow-y'],
      { message: 'Unexpected axis overflow: use `overflow` with a single value' },
    ],
    'declaration-property-value-disallowed-list': [
      { overflow: ['/\\s/'] },
      { message: 'Unexpected two-value overflow: use `overflow` with a single value' },
    ],

    // Names are kebab-case:
    'selector-class-pattern': kebabCase,
    'custom-property-pattern': kebabCase,
    'scss/at-mixin-pattern': kebabCase,
    'scss/at-function-pattern': kebabCase,
    'scss/dollar-variable-pattern': kebabCase,
    'scss/percent-placeholder-pattern': kebabCase,

    // Strings use double quotes. One copy per syntax: the plain one reads CSS
    // (a `<style>` block), the `scss/` one reads SCSS (`.scss` files and
    // `<style lang="scss">`); each ignores the other's code:
    '@stylistic/string-quotes': 'double',
    '@stylistic/scss/string-quotes': 'double',

    // Lines are at most 95 characters, as in ESLint (`@stylistic/max-len`). The URL in a
    // `url()` or an `@use` is not counted. Two copies, as with the quotes. Not fixable:
    // wrap by hand:
    '@stylistic/max-line-length': 95,
    '@stylistic/scss/max-line-length': 95,

    // Correctness. SCSS at-rules (`@use`, `@include`, `@mixin`, `@if`)
    // need the scss version:
    'at-rule-no-unknown': null,
    'scss/at-rule-no-unknown': true,
    'scss/no-global-function-names': true,
    'property-no-unknown': true,
    'unit-no-unknown': true,
    'color-no-invalid-hex': true,
    'block-no-empty': true,
    'function-calc-no-unspaced-operator': true,
    // A fallback right before the property it backs up
    // (`height: 100vh; height: 100dvh;`) is allowed:
    'declaration-block-no-duplicate-properties': [
      true,
      { ignore: ['consecutive-duplicates-with-different-values'] },
    ],

    // Property order. Blockless `@include`s (`@include fx.cover-parent;`) go first, so the
    // declarations after them override what they set, and the property sorter never moves
    // a declaration across one. Then the declarations, the block at-rules
    // (`@include fx.breakpoint { ... }`, `@media`) and the nested rules. `disableFix`: the
    // fixer would move an include below the nested rules, past the breakpoint blocks that
    // override it, so this order is reported and fixed by hand:
    'order/order': [
      [
        'custom-properties',
        {
          type: 'at-rule',
          name: 'include',
          hasBlock: false,
        },
        'declarations',
        {
          type: 'at-rule',
          hasBlock: true,
        },
        'rules',
      ],
      {
        unspecified: 'ignore',
        disableFix: true,
      },
    ],
    // Longhands sit with their shorthand; properties not listed are free:
    'order/properties-order': [
      [
        {
          groupName: 'content',
          properties: ['content'],
        },
        {
          groupName: 'flex and grid item',
          properties: [
            'flex', 'flex-grow', 'flex-shrink', 'flex-basis',
            'place-self', 'align-self', 'justify-self', 'order',
            'grid-column', 'grid-column-start', 'grid-column-end',
            'grid-row', 'grid-row-start', 'grid-row-end',
            'grid-area',
          ],
        },
        {
          groupName: 'box sizing',
          properties: ['box-sizing'],
        },
        {
          groupName: 'size',
          properties: [
            'height', 'max-height', 'min-height',
            'width', 'max-width', 'min-width',
            'aspect-ratio', 'object-fit', 'object-position',
          ],
        },
        {
          groupName: 'text',
          properties: [
            'color', 'font', 'font-family', 'font-size', 'line-height', 'letter-spacing',
            'text-align', 'text-transform',
            'text-decoration', 'text-decoration-line', 'text-decoration-style',
            'text-decoration-color', 'text-decoration-thickness',
            'text-overflow', 'white-space', 'word-break', 'overflow-wrap',
            'font-weight', 'font-style',
            'list-style', 'list-style-type', 'list-style-position', 'list-style-image',
          ],
        },
        {
          groupName: 'border and surface',
          properties: [
            'border',
            'border-top', 'border-top-width', 'border-top-style', 'border-top-color',
            'border-right', 'border-right-width', 'border-right-style', 'border-right-color',
            'border-bottom', 'border-bottom-width', 'border-bottom-style', 'border-bottom-color',
            'border-left', 'border-left-width', 'border-left-style', 'border-left-color',
            'border-width', 'border-style', 'border-color',
            'border-radius', 'border-top-left-radius', 'border-top-right-radius',
            'border-bottom-right-radius', 'border-bottom-left-radius',
            'outline', 'outline-width', 'outline-style', 'outline-color', 'outline-offset',
            'background', 'background-color', 'background-image', 'background-position',
            'background-size', 'background-repeat', 'background-attachment',
            'background-origin', 'background-clip', 'background-blend-mode',
            'box-shadow', 'filter', 'backdrop-filter', 'mix-blend-mode',
          ],
        },
        {
          groupName: 'visibility',
          properties: ['opacity', 'visibility', 'clip', 'clip-path'],
        },
        {
          groupName: 'spacing',
          properties: [
            'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
            'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
          ],
        },
        {
          groupName: 'position',
          properties: [
            'position', 'inset', 'top', 'left', 'right', 'bottom', 'z-index', 'isolation',
          ],
        },
        {
          groupName: 'container',
          properties: [
            'display',
            'flex-direction', 'flex-wrap', 'flex-flow',
            'justify-content', 'justify-items', 'align-items', 'align-content',
            'place-content', 'place-items',
            'grid-template-columns', 'grid-template-rows', 'grid-template-areas',
            'grid-auto-columns', 'grid-auto-rows', 'grid-auto-flow',
            'grid-template', 'grid',
          ],
        },
        {
          groupName: 'gap',
          properties: ['gap', 'row-gap', 'column-gap'],
        },
        {
          groupName: 'transform',
          properties: ['transform', 'translate', 'rotate', 'scale', 'transform-origin', 'will-change'],
        },
        {
          groupName: 'motion',
          properties: [
            'transition', 'transition-property', 'transition-duration',
            'transition-timing-function', 'transition-delay',
            'animation', 'animation-name', 'animation-duration', 'animation-timing-function',
            'animation-delay', 'animation-iteration-count', 'animation-direction',
            'animation-fill-mode', 'animation-play-state',
          ],
        },
        {
          groupName: 'overflow and scroll',
          properties: [
            'overflow', 'overflow-x', 'overflow-y',
            'scroll-behavior',
            'scroll-margin', 'scroll-margin-top', 'scroll-margin-right',
            'scroll-margin-bottom', 'scroll-margin-left',
            'scroll-padding', 'scroll-padding-top', 'scroll-padding-right',
            'scroll-padding-bottom', 'scroll-padding-left',
            'scroll-snap-type', 'scroll-snap-align', 'scroll-snap-stop',
          ],
        },
        {
          groupName: 'interaction',
          properties: ['cursor', 'user-select', 'pointer-events', 'resize'],
        },
      ],
      { unspecified: 'ignore' },
    ],
  },
};
