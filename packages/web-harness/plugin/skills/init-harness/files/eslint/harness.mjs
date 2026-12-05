// Agreed rules of the harness. Spread them last into the project's config, so they win.
import importX from 'eslint-plugin-import-x';
import jsdoc from 'eslint-plugin-jsdoc';


export default [
  {
    plugins: {
      'import-x': importX,
      jsdoc,
    },
    rules: {
      // Allman braces; a block written on one line may stay there. A statement without braces
      // starts on its condition's line:
      '@stylistic/brace-style': ['error', 'allman', { allowSingleLine: true }],
      '@stylistic/nonblock-statement-body-position': ['error', 'beside'],

      eqeqeq: ['error', 'always'],
      'func-style': ['error', 'expression'],
      'no-magic-numbers': ['error', {
        ignore: [-1, 0, 1, 2],
        ignoreArrayIndexes: true,
        enforceConst: true,
      }],

      'import-x/order': ['error', {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        pathGroups: [
          {
            pattern: '~/**',
            group: 'internal',
          },
          {
            pattern: '~~/**',
            group: 'internal',
          },
          {
            pattern: '#*',
            group: 'internal',
          },
        ],
        warnOnUnassignedImports: 'top',
      }],

      // No empty stubs from the fixer: a description is written by hand.
      'jsdoc/require-jsdoc': ['error', {
        enableFixer: false,
        publicOnly: true,
        require: {
          ArrowFunctionExpression: true,
          FunctionDeclaration: true,
        },
      }],
      'jsdoc/require-param': ['error', { enableFixer: false }],
      'jsdoc/require-returns': ['error', { enableFixer: false }],

      // Object literals, type literals and interfaces: from two members up, one per line and the braces on their own lines.
      // Every other list (destructuring, imports, exports, enums, arrays, calls, parameters, type parameters) keeps the project's formatting:
      '@stylistic/list-style': ['error', {
        overrides: {
          '()': 'off',
          '[]': 'off',
          '<>': 'off',
          '{}': { singleLine: { maxItems: 1 } },
          ObjectPattern: 'off',
          ImportDeclaration: 'off',
          ExportNamedDeclaration: 'off',
          ImportAttributes: 'off',
          TSEnumBody: 'off',
        },
      }],
    },
  },
  {
    files: ['**/*.vue'],
    rules: {
      'vue/html-self-closing': ['error', { html: { void: 'always' } }],
      // `v-if`, `v-else-if` and `v-else` last, after the events; the rest in any order:
      'vue/attributes-order': ['error', {
        order: [
          [
            'DEFINITION',
            'LIST_RENDERING',
            'RENDER_MODIFIERS',
            'GLOBAL',
            'UNIQUE',
            'SLOT',
            'TWO_WAY_BINDING',
            'OTHER_DIRECTIVES',
            'OTHER_ATTR',
            'EVENTS',
            'CONTENT',
          ],
          'CONDITIONALS',
        ],
      }],
    },
  },
  {
    // Test inputs and expected values are literals by nature:
    files: ['**/*.test.*', '**/*.spec.*'],
    rules: {
      'no-magic-numbers': ['off'],
    },
  },
];


// Only for projects with type-aware linting (`parserOptions.projectService` or `project`).
export const typeAware = [
  {
    files: ['**/*.ts', '**/*.vue'],
    rules: {
      '@typescript-eslint/prefer-nullish-coalescing': ['error'],
      // Module-level constant values are UPPER_SNAKE_CASE:
      '@typescript-eslint/naming-convention': ['error', {
        selector: 'variable',
        modifiers: ['global', 'const'],
        types: ['boolean', 'number', 'string'],
        format: ['UPPER_CASE'],
      }],
    },
  },
];
