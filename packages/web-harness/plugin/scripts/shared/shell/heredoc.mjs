import { isSpace } from './syntax.mjs';


/**
 * Reads the word after `<<`, with or without quotes.
 * @param {string} text The command line.
 * @param {number} start The index after `<<` (or `<<-`).
 * @returns {{ delimiter: string, end: number }} The delimiter and the index after it.
 */
export const readDelimiter = (text, start) =>
{
  let index = start;
  while (isSpace(text[index])) index++;

  const quote = text[index] === '\'' || text[index] === '"' ? text[index] : '';
  if (quote) index++;

  let delimiter = '';
  while (index < text.length && (quote ? text[index] !== quote : !/[\s;|&<>()]/.test(text[index])))
  {
    delimiter += text[index];
    index++;
  }

  return {
    delimiter,
    end: quote ? index + 1 : index,
  };
};


/**
 * Gives the index after the line that closes a heredoc body.
 * @param {string} text The command line.
 * @param {number} start The index where the body starts.
 * @param {{ delimiter: string, stripTabs: boolean }} heredoc The heredoc, as `readDelimiter` read it.
 * @returns {number} The index after the closing line.
 */
export const skipHeredoc = (text, start, heredoc) =>
{
  let index = start;
  while (index < text.length)
  {
    const newline = text.indexOf('\n', index);
    const lineEnd = newline === -1 ? text.length : newline;
    const raw = text.slice(index, lineEnd).replace(/\r$/, '');
    const line = heredoc.stripTabs ? raw.replace(/^\t+/, '') : raw;

    index = lineEnd + 1;
    if (line === heredoc.delimiter) return index;
  }

  return text.length;
};


/**
 * Reads the PowerShell here-string that starts at `at`: `@'` or `@"`, a line break, then text up to a line that starts with `'@` or `"@`.
 * Gives its text, its quote and the index after it, or null when no here-string starts there.
 * @param {string} text The command line.
 * @param {number} at The index to read at.
 * @returns {{ quote: string, text: string, end: number } | null} The here-string.
 */
export const readHereString = (text, at) =>
{
  const opening = /^@(['"])[ \t]*\r?\n/.exec(text.slice(at));
  if (!opening) return null;

  const [marker, quote] = opening;
  const bodyStart = at + marker.length;
  const close = text.indexOf(`\n${quote}@`, bodyStart - 1);

  return {
    quote,
    text: text.slice(bodyStart, close === -1 ? text.length : close).replace(/\r$/, ''),
    end: close === -1 ? text.length : close + 3,
  };
};
