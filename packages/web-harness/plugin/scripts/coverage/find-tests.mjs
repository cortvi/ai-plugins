// Finding the tests. A call is `describe`, `it` or `test`, any modifiers, then `(`. Nesting comes from the
// calls: whatever sits inside the parentheses of a `describe` belongs to it.

import { KINDS } from './constants.mjs';
import { isClosing, isOpening, isPunct, skipGroup } from './tokens.mjs';


const SUITES = new Set(['describe']);
const TESTS = new Set(['it', 'test']);
// Playwright writes its suites as `test.describe(...)`; `test.describe.configure(...)` is no suite:
const PLAYWRIGHT_TEST = 'test';
const PLAYWRIGHT_SUITE = 'describe';
// What can sit between `it` and its call: `it.only(...)`, `it.each(table)(...)`, `it.skipIf(cond)(...)`, `test.fixme(...)`:
const MODIFIERS = new Set(['only', 'skip', 'todo', 'each', 'for', 'concurrent', 'sequential', 'shuffle', 'fails', 'runIf', 'skipIf', 'fixme', 'fail', 'slow', 'serial', 'parallel']);
const FLAG_MODIFIERS = new Set(Object.values(KINDS).map(({ flag }) => flag));
// In Playwright these also have a conditional form inside a test body, `test.skip(width < 800, 'mobile only')`, which is no test:
const CONDITIONAL_MODIFIERS = new Set(['skip', 'fixme', 'fail', 'slow']);
// The ones that take a table or a condition before the call itself: `it.each(table)('title', fn)`:
const ARGUMENT_MODIFIERS = new Set(['each', 'for', 'runIf', 'skipIf']);


// Reads `name.modifier(...)...(` at `start`. Gives the position of the call's `(`, its flags, its last modifier and
// whether it is a Playwright suite, or null when it is no call:
const readCall = (tokens, start) =>
{
  const flags = [];
  let index = start + 1;
  let lastModifier = null;
  let isPlaywrightSuite = false;

  if (tokens[start].value === PLAYWRIGHT_TEST && isPunct(tokens[index], '.') && tokens[index + 1]?.value === PLAYWRIGHT_SUITE)
  {
    isPlaywrightSuite = true;
    index += 2;
  }

  while (isPunct(tokens[index], '.') && tokens[index + 1]?.type === 'word' && MODIFIERS.has(tokens[index + 1].value))
  {
    const modifier = tokens[index + 1].value;
    lastModifier = modifier;
    if (FLAG_MODIFIERS.has(modifier)) flags.push(modifier);

    index += 2;
    if (!ARGUMENT_MODIFIERS.has(modifier)) continue;

    if (isPunct(tokens[index], '(')) index = skipGroup(tokens, index);
    else if (tokens[index]?.type === 'template') index++;
  }

  return isPunct(tokens[index], '(') ? {
    open: index,
    flags,
    lastModifier,
    isPlaywrightSuite,
  } : null;
};

// Whether the first argument of the call whose `(` is at `open` is a string, or a template without `${}`, and nothing else:
const hasPlainTitle = (tokens, open) =>
{
  const first = tokens[open + 1];
  const isPlain = first?.type === 'string' || (first?.type === 'template' && !first.hasExpression);

  return isPlain && (isPunct(tokens[open + 2], ',') || isPunct(tokens[open + 2], ')'));
};

// The first argument of the call whose `(` is at `open`, as a title:
const readTitle = (tokens, source, open) =>
{
  const first = tokens[open + 1];
  if (!first || isPunct(first, ')')) return '';
  if (hasPlainTitle(tokens, open)) return first.value.replace(/\s+/g, ' ');

  // Anything else is shown as written, up to the comma or bracket that ends the argument:
  let depth = 0;
  let last = first;
  for (let index = open + 1; index < tokens.length; index++)
  {
    const token = tokens[index];
    if (isOpening(token)) depth++;
    if (isClosing(token)) depth--;
    if (depth < 0 || (depth === 0 && isPunct(token, ','))) break;

    last = token;
  }

  return source.slice(first.start, last.end).replace(/\s+/g, ' ');
};

export const findTests = (tokens, source) =>
{
  const root = [];
  const open = [];
  let depth = 0;

  for (let index = 0; index < tokens.length; index++)
  {
    const token = tokens[index];

    if (token.type === 'punct')
    {
      if (token.value === '(') depth++;

      if (token.value === ')')
      {
        depth--;
        while (open.length > 0 && open.at(-1).depth >= depth) open.pop();
      }

      continue;
    }

    const isNamed = token.type === 'word' && (SUITES.has(token.value) || TESTS.has(token.value));
    if (!isNamed || tokens[index - 1]?.value === '.') continue;

    const call = readCall(tokens, index);
    if (!call) continue;

    // `test.skip(width < 800, 'mobile only')` and the like are not tests:
    const isConditional = token.value === PLAYWRIGHT_TEST && !call.isPlaywrightSuite && CONDITIONAL_MODIFIERS.has(call.lastModifier) && !hasPlainTitle(tokens, call.open);
    if (isConditional) continue;

    const isSuite = SUITES.has(token.value) || call.isPlaywrightSuite;

    const node = {
      title: readTitle(tokens, source, call.open),
      flags: call.flags,
      children: isSuite ? [] : null,
    };
    (open.at(-1)?.node.children ?? root).push(node);

    // The call's own `(` is read here, so the loop moves on from it:
    if (isSuite) open.push({ node, depth });
    depth++;
    index = call.open;
  }

  return root;
};
