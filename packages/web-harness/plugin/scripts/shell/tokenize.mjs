import { readDelimiter, readHereString, skipHeredoc } from './heredoc.mjs';
import { findSubstitutions, readSubstitution } from './substitution.mjs';
import { POWERSHELL, SYNTAX, isSpace } from './syntax.mjs';


/**
 * Splits a command line into segments of words, following the quoting rules of the shell it is written in. Quotes group
 * words and are removed, comments and heredoc bodies are skipped, redirect targets and descriptors are dropped,
 * and the commands inside `$(...)` in double quotes are returned apart. A segment that runs inside a substitution
 * has `isSubstitution` set: its output is consumed by the command around it. An unquoted substitution leaves a mark in
 * the word it stands in (the `$` of `$(...)`, an opening backtick), so that word never reads as a plain one, and the
 * command around it goes on after the substitution.
 * @param {string} command The command line.
 * @param {string} shell The shell it is written in.
 * @returns {{ segments: string[][], nested: object[] }} The segments, and the commands to read apart.
 */
export const tokenize = (command, shell) =>
{
  const { escape, escapable, breaks, descriptor } = SYNTAX[shell];
  const isPowerShell = shell === POWERSHELL;
  const segments = [];
  const nested = [];
  const heredocs = [];
  // For each open parenthesis, whether it opens a `$(`:
  const parens = [];
  // The words of the command around each open substitution:
  const outer = [];
  let tokens = [];
  let word = '';
  let hasWord = false;
  let skipWord = false;
  let isInBackticks = false;
  let quote = '';
  let index = 0;

  // POSIX groups commands with `{ ...; }`, where the braces are words of their own. Anywhere else they belong to a word (`${name}`, `{a,b}`):
  const isGroupBrace = (char, next) =>
  {
    if (isPowerShell || hasWord) return false;

    return char === '}' || (char === '{' && (next === undefined || isSpace(next) || next === '\n'));
  };

  const endWord = () =>
  {
    if (!hasWord) return;
    if (!skipWord) tokens.push(word);

    skipWord = false;
    word = '';
    hasWord = false;
  };

  // A number that touches a redirect is a descriptor, not an argument:
  const endRedirectWord = () =>
  {
    if (!descriptor.test(word))
    {
      endWord();
      return;
    }

    word = '';
    hasWord = false;
  };

  const endSegment = () =>
  {
    endWord();
    skipWord = false;
    if (tokens.length) segments.push(Object.assign(tokens, { isSubstitution: outer.length > 0 }));

    tokens = [];
  };

  while (index < command.length)
  {
    const at = index++;
    const char = command[at];
    const next = command[index];

    // Inside quotes:
    if (quote)
    {
      if (char === quote)
      {
        // PowerShell writes a quote inside a string of the same quote by doubling it:
        if (isPowerShell && next === quote)
        {
          word += quote;
          index++;
          continue;
        }

        quote = '';
        continue;
      }

      // Single quotes hold everything as it is. Double quotes have escapes and substitutions:
      if (quote === '"')
      {
        if (char === escape && next !== undefined && (escapable?.includes(next) ?? true))
        {
          word += next;
          index++;
          continue;
        }

        const substitution = readSubstitution(command, at, shell);
        if (substitution)
        {
          nested.push({ text: substitution.inner, shell, isSubstitution: true });
          word += command.slice(at, substitution.end);
          index = substitution.end;
          continue;
        }
      }

      word += char;
      continue;
    }

    // Outside quotes:
    if (char === '\'' || char === '"')
    {
      quote = char;
      hasWord = true;
      continue;
    }

    const hereString = isPowerShell && !hasWord ? readHereString(command, at) : null;
    if (hereString)
    {
      if (hereString.quote === '"') nested.push(...findSubstitutions(hereString.text, shell));

      word += hereString.text;
      hasWord = true;
      index = hereString.end;
      continue;
    }

    if (char === escape)
    {
      // Before a line break it continues the line; anywhere else it makes the next character a plain one:
      const isContinuation = next === '\n' || (next === '\r' && command[index + 1] === '\n');
      if (isContinuation)
      {
        endWord();
        index += next === '\r' ? 2 : 1;
      }
      else if (next !== undefined)
      {
        word += next;
        hasWord = true;
        index++;
      }

      continue;
    }

    // A `#` that starts a word comments out the rest of the line:
    if (char === '#' && !hasWord)
    {
      while (index < command.length && command[index] !== '\n') index++;
      continue;
    }

    if (isSpace(char))
    {
      endWord();
      continue;
    }

    if (breaks.has(char) || isGroupBrace(char, next))
    {
      let isOpening = false;
      let isClosing = false;
      if (char === '`')
      {
        isOpening = !isInBackticks;
        isClosing = isInBackticks;
        isInBackticks = !isInBackticks;
      }

      if (char === '(')
      {
        isOpening = command[at - 1] === '$';
        parens.push(isOpening);
      }

      if (char === ')') isClosing = parens.pop() === true;

      if (isOpening)
      {
        // The word that holds the substitution is kept, marked, and the command goes on after the substitution's own commands:
        if (char === '`')
        {
          word += char;
          hasWord = true;
        }

        endWord();
        outer.push(tokens);
        tokens = [];
      }
      else
      {
        endSegment();
        if (isClosing) tokens = outer.pop();
      }

      while (char === '\n' && heredocs.length) index = skipHeredoc(command, index, heredocs.shift());
      continue;
    }

    if (char === '&')
    {
      if (next !== '>')
      {
        endSegment();
        continue;
      }

      // `&>file`:
      endWord();
      index += command[index + 1] === '>' ? 2 : 1;
      skipWord = true;
      continue;
    }

    if (char === '>')
    {
      endRedirectWord();
      if (next === '>') index++;

      // `>&2` duplicates a descriptor, anything else names a file that is written, not read:
      if (command[index] === '&')
      {
        index++;
        while (/[\d-]/.test(command[index] ?? '')) index++;
        continue;
      }

      skipWord = true;
      continue;
    }

    if (char === '<')
    {
      endRedirectWord();

      // PowerShell's `<# ... #>` comment:
      if (isPowerShell && next === '#')
      {
        const end = command.indexOf('#>', index + 1);
        index = end === -1 ? command.length : end + 2;
        continue;
      }

      if (isPowerShell || next !== '<' || command[index + 1] === '<') continue;

      // `<<DELIM` or `<<-DELIM`; the body starts on the next line:
      const stripTabs = command[index + 1] === '-';
      const { delimiter, end } = readDelimiter(command, index + (stripTabs ? 2 : 1));
      heredocs.push({ delimiter, stripTabs });
      index = end;
      continue;
    }

    word += char;
    hasWord = true;
  }

  endSegment();

  // Substitutions that are never closed:
  while (outer.length)
  {
    tokens = outer.pop();
    endSegment();
  }

  return { segments, nested };
};
