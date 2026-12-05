import { POSIX, SYNTAX } from './syntax.mjs';


// Gives the index after the quoted string that starts at `start`, or the end of the text when it isn't closed:
const skipQuoted = (text, start, escape) =>
{
  const quote = text[start];
  let index = start + 1;
  while (index < text.length && text[index] !== quote) index += quote === '"' && text[index] === escape ? 2 : 1;

  return Math.min(index + 1, text.length);
};


// Gives the index of the `)` that closes a `$(` whose contents start at `start`, or the end of the text:
const findClosingParen = (text, start, escape) =>
{
  let depth = 1;
  let index = start;
  while (index < text.length)
  {
    const char = text[index];
    if (char === escape)
    {
      index += 2;
      continue;
    }

    if (char === '\'' || char === '"')
    {
      index = skipQuoted(text, index, escape);
      continue;
    }

    if (char === '(') depth++;
    if (char === ')' && --depth === 0) return index;

    index++;
  }

  return text.length;
};


/**
 * Reads the `$(...)` that starts at `at`, or a pair of backticks in POSIX. Gives the command inside and the index after it, or null.
 * @param {string} text The command line.
 * @param {number} at The index to read at.
 * @param {string} shell The shell it is written in.
 * @returns {{ inner: string, end: number } | null} The command inside and the index after it.
 */
export const readSubstitution = (text, at, shell) =>
{
  const { escape } = SYNTAX[shell];
  let close;
  let inner;

  if (text.startsWith('$(', at))
  {
    close = findClosingParen(text, at + 2, escape);
    inner = text.slice(at + 2, close);
  }
  else if (text[at] === '`' && shell === POSIX)
  {
    close = at + 1;
    while (close < text.length && text[close] !== '`') close += text[close] === escape ? 2 : 1;
    inner = text.slice(at + 1, close);
  }
  else
  {
    return null;
  }

  return {
    inner,
    end: Math.min(close + 1, text.length),
  };
};


/**
 * The commands of every `$(...)` in a text.
 * @param {string} text The text to search.
 * @param {string} shell The shell it is written in.
 * @returns {object[]} One `{ text, shell, isSubstitution }` per substitution.
 */
export const findSubstitutions = (text, shell) =>
{
  const found = [];
  for (let index = 0; index < text.length; index++)
  {
    const substitution = readSubstitution(text, index, shell);
    if (!substitution) continue;

    found.push({ text: substitution.inner, shell, isSubstitution: true });
    index = substitution.end - 1;
  }

  return found;
};
