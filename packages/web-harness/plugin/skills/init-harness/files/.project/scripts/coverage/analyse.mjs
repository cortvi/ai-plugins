// What one test file holds.

import { readText } from '../shared/files.mjs';
import { findReason } from './comment.mjs';
import { findTests } from './find-tests.mjs';
import { collectGaps } from './gaps.mjs';
import { findImports } from './imports.mjs';
import { tokenize } from './lexer.mjs';


export const analyse = (path) =>
{
  const source = readText(path);
  const { tokens, leadingComments } = tokenize(source);
  const tests = findTests(tokens, source);

  return {
    path,
    folder: path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '.',
    name: path.slice(path.lastIndexOf('/') + 1),
    reason: findReason(leadingComments),
    imports: findImports(tokens),
    tests,
    gaps: collectGaps(tests),
  };
};
