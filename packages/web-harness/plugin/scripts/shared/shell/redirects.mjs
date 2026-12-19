import { readDelimiter } from './heredoc.mjs';
import { endRedirectWord, endSegment, endWord } from './state.mjs';


// PowerShell's `<# ... #>` comment, whose `<` is at `at`; the index after it:
const skipBlockComment = (command, at) =>
{
  const end = command.indexOf('#>', at + 2);

  return end === -1 ? command.length : end + 2;
};


// `<<DELIM` or `<<-DELIM`, whose first `<` is at `at`; the body starts on the next line:
const readHeredocStart = (state, at) =>
{
  const { command } = state;
  const stripTabs = command[at + 2] === '-';
  const { delimiter, end } = readDelimiter(command, at + (stripTabs ? 3 : 2));

  state.heredocs.push({ delimiter, stripTabs });
  state.index = end;
};


/**
 * Reads an `&`: it ends the command, unless it starts `&>file`, whose target is written, not read.
 * @param {object} state The state.
 * @param {number} at The index of the character.
 * @returns {boolean} Whether the character was an `&`.
 */
export const readAmpersand = (state, at) =>
{
  const { command } = state;
  if (command[at] !== '&') return false;

  if (command[at + 1] !== '>')
  {
    endSegment(state);
    return true;
  }

  endWord(state);
  state.index += command[at + 2] === '>' ? 2 : 1;
  state.skipWord = true;
  return true;
};


/**
 * Reads a `>` or `>>`: the word after it names a file that is written, not read, and `>&2` duplicates a descriptor.
 * @param {object} state The state.
 * @param {number} at The index of the character.
 * @returns {boolean} Whether the character was a `>`.
 */
export const readOutputRedirect = (state, at) =>
{
  const { command } = state;
  if (command[at] !== '>') return false;

  endRedirectWord(state);
  if (command[at + 1] === '>') state.index++;

  if (command[state.index] === '&')
  {
    state.index++;
    while (/[\d-]/.test(command[state.index] ?? '')) state.index++;
    return true;
  }

  state.skipWord = true;
  return true;
};


/**
 * Reads a `<`: a PowerShell block comment, a POSIX heredoc, or a redirect whose target is read like any word.
 * @param {object} state The state.
 * @param {number} at The index of the character.
 * @returns {boolean} Whether the character was a `<`.
 */
export const readInputRedirect = (state, at) =>
{
  const { command } = state;
  if (command[at] !== '<') return false;

  endRedirectWord(state);

  if (state.isPowerShell)
  {
    if (command[at + 1] === '#') state.index = skipBlockComment(command, at);

    return true;
  }

  if (command[at + 1] === '<' && command[at + 2] !== '<') readHeredocStart(state, at);

  return true;
};
