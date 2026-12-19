import { readHereString } from './heredoc.mjs';
import { append, endWord } from './state.mjs';
import { findSubstitutions, readSubstitution } from './substitution.mjs';


// Inside double quotes, an escape stands for the character it escapes, and the commands of a `$(...)` are returned apart:
const readDoubleQuoted = (state, at) =>
{
  const { command, shell, syntax } = state;
  const next = command[at + 1];

  if (command[at] === syntax.escape && next !== undefined && (syntax.escapable?.includes(next) ?? true))
  {
    append(state, next);
    state.index++;
    return true;
  }

  const substitution = readSubstitution(command, at, shell);
  if (!substitution) return false;

  state.nested.push({ text: substitution.inner, shell, isSubstitution: true });
  append(state, command.slice(at, substitution.end));
  state.index = substitution.end;
  return true;
};


/**
 * Reads a character inside quotes. The closing quote ends the quotes; single quotes hold everything else as it is.
 * @param {object} state The state.
 * @param {number} at The index of the character.
 * @returns {boolean} Whether the character was inside quotes.
 */
export const readQuoted = (state, at) =>
{
  const { command, quote } = state;
  if (!quote) return false;

  const char = command[at];
  if (char !== quote)
  {
    if (quote !== '"' || !readDoubleQuoted(state, at)) append(state, char);

    return true;
  }

  // PowerShell writes a quote inside a string of the same quote by doubling it:
  if (state.isPowerShell && command[at + 1] === quote)
  {
    append(state, quote);
    state.index++;
  }
  else
  {
    state.quote = '';
  }

  return true;
};


/**
 * Reads a quote that opens a string.
 * @param {object} state The state.
 * @param {number} at The index of the character.
 * @returns {boolean} Whether the character opened one.
 */
export const readQuoteStart = (state, at) =>
{
  const char = state.command[at];
  if (char !== '\'' && char !== '"') return false;

  state.quote = char;
  state.hasWord = true;
  return true;
};


/**
 * Reads a PowerShell here-string as one word; its substitutions are returned apart when it is in double quotes.
 * @param {object} state The state.
 * @param {number} at The index of the character.
 * @returns {boolean} Whether a here-string started there.
 */
export const readHereWord = (state, at) =>
{
  const hereString = state.isPowerShell && !state.hasWord ? readHereString(state.command, at) : null;
  if (!hereString) return false;

  if (hereString.quote === '"') state.nested.push(...findSubstitutions(hereString.text, state.shell));

  append(state, hereString.text);
  state.index = hereString.end;
  return true;
};


/**
 * Reads the escape character outside quotes. Before a line break it continues the line; anywhere else it makes the
 * next character a plain one.
 * @param {object} state The state.
 * @param {number} at The index of the character.
 * @returns {boolean} Whether the character was the escape.
 */
export const readEscape = (state, at) =>
{
  const { command } = state;
  if (command[at] !== state.syntax.escape) return false;

  const next = command[at + 1];
  const isContinuation = next === '\n' || (next === '\r' && command[at + 2] === '\n');
  if (isContinuation)
  {
    endWord(state);
    state.index += next === '\r' ? 2 : 1;
  }
  else if (next !== undefined)
  {
    append(state, next);
    state.index++;
  }

  return true;
};
