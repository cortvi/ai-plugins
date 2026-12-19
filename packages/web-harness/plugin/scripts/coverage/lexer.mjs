// Reading the source. The lexer keeps words, strings, templates and punctuation, and drops comments and
// regular expressions, so a title or an import inside a comment or a string is never read as code.


// A regular expression can start after these words; after any other word, a `/` divides:
const WORDS_BEFORE_REGEX = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'void', 'delete', 'throw', 'new', 'instanceof', 'yield', 'await']);
const PUNCTUATION_BEFORE_DIVISION = new Set([')', ']']);


const isWordChar = (char) => /[\p{L}\p{N}_$]/u.test(char);

// The index after a quoted string that starts at `start`; an unterminated one ends at the line:
const skipString = (source, start) =>
{
  const quote = source[start];
  let index = start + 1;
  while (index < source.length && source[index] !== quote && source[index] !== '\n') index += source[index] === '\\' ? 2 : 1;

  return source[index] === quote ? index + 1 : index;
};

// The end of a template literal that starts at `start`, and whether it holds `${}`:
const skipTemplate = (source, start) =>
{
  let index = start + 1;
  let hasExpression = false;
  while (index < source.length && source[index] !== '`')
  {
    if (source[index] === '\\')
    {
      index += 2;
      continue;
    }

    if (source[index] !== '$' || source[index + 1] !== '{')
    {
      index++;
      continue;
    }

    hasExpression = true;
    let depth = 1;
    index += 2;
    while (index < source.length && depth > 0)
    {
      const char = source[index];
      if (char === '\'' || char === '"') index = skipString(source, index);
      else if (char === '`') index = skipTemplate(source, index).end;
      else
      {
        depth += char === '{' ? 1 : char === '}' ? -1 : 0;
        index++;
      }
    }
  }

  return {
    end: Math.min(index + 1, source.length),
    hasExpression,
  };
};

// The end of a regular expression literal that starts at `start`, or -1 when it is not one:
const skipRegex = (source, start) =>
{
  let index = start + 1;
  let isClass = false;
  while (index < source.length && source[index] !== '\n')
  {
    const char = source[index];
    if (char === '\\') index++;
    else if (char === '[') isClass = true;
    else if (char === ']') isClass = false;
    else if (char === '/' && !isClass)
    {
      index++;
      while (/[a-z]/i.test(source[index] ?? '')) index++;

      return index;
    }

    index++;
  }

  return -1;
};

const canStartRegex = (previous) =>
{
  if (!previous) return true;
  if (previous.type === 'word') return WORDS_BEFORE_REGEX.has(previous.value);

  return previous.type === 'punct' && !PUNCTUATION_BEFORE_DIVISION.has(previous.value);
};

// Undoes the escapes a test title can plausibly hold:
const unescape = (text) => text.replace(/\\(['"`\\])/g, '$1');

export const tokenize = (source) =>
{
  const tokens = [];
  const leadingComments = [];
  let index = 0;

  const push = (type, end, value = source.slice(index, end), extra = {}) =>
  {
    tokens.push({
      type,
      value,
      start: index,
      end,
      ...extra,
    });
    index = end;
  };

  while (index < source.length)
  {
    const char = source[index];
    const next = source[index + 1];

    if (/\s/.test(char))
    {
      index++;
    }
    else if ((char === '/' && next === '/') || (char === '#' && next === '!' && index === 0))
    {
      const end = source.indexOf('\n', index);
      index = end === -1 ? source.length : end;
    }
    else if (char === '/' && next === '*')
    {
      const close = source.indexOf('*/', index + 2);
      const end = close === -1 ? source.length : close + 2;
      if (tokens.length === 0 && source.startsWith('/**', index)) leadingComments.push(source.slice(index, end));

      index = end;
    }
    else if (char === '\'' || char === '"')
    {
      const end = skipString(source, index);
      push('string', end, unescape(source.slice(index + 1, source[end - 1] === char ? end - 1 : end)));
    }
    else if (char === '`')
    {
      const { end, hasExpression } = skipTemplate(source, index);
      push('template', end, unescape(source.slice(index + 1, end - 1)), { hasExpression });
    }
    else if (char === '/' && canStartRegex(tokens.at(-1)))
    {
      // A `/` that no regular expression closes is a division:
      const end = skipRegex(source, index);
      if (end === -1) push('punct', index + 1);
      else index = end;
    }
    else if (isWordChar(char))
    {
      let end = index;
      while (end < source.length && isWordChar(source[end])) end++;

      push('word', end);
    }
    else
    {
      push('punct', index + 1);
    }
  }

  return {
    tokens,
    leadingComments,
  };
};
