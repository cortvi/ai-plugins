// Imports of the project's own files: `import ... from 'x'`, `import 'x'`, `export ... from 'x'`,
// `import('x')` and `require('x')`.

import { byText } from '../shared/sort.mjs';
import { isPunct } from './tokens.mjs';


// Imports of the project's own files: relative paths and the usual aliases. Packages are left out.
const APP_IMPORT_PATTERN = /^(\.{1,2}(\/|$)|~~?\/|@\/)/;


export const findImports = (tokens) =>
{
  const specifiers = tokens.flatMap((token, index) =>
  {
    if (token.type !== 'word' || isPunct(tokens[index - 1], '.')) return [];

    const next = tokens[index + 1];
    const isCall = (token.value === 'import' || token.value === 'require') && isPunct(next, '(');
    const isStatement = token.value === 'from' || (token.value === 'import' && !isCall);
    const target = isCall ? tokens[index + 2] : next;

    return (isCall || isStatement) && target?.type === 'string' ? [target.value] : [];
  });

  return [...new Set(specifiers.filter((specifier) => APP_IMPORT_PATTERN.test(specifier)))].sort(byText);
};
