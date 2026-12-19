import { skipHeredoc } from './heredoc.mjs';
import { append, endSegment, endWord, enterSubstitution, leaveSubstitution } from './state.mjs';
import { isSpace } from './syntax.mjs';


// POSIX groups commands with `{ ...; }`, where the braces are words of their own. Anywhere else they belong to a word (`${name}`, `{a,b}`):
const isGroupBrace = (state, char, next) =>
{
  if (state.isPowerShell || state.hasWord) return false;

  return char === '}' || (char === '{' && (next === undefined || isSpace(next) || next === '\n'));
};


// Whether a break character opens a substitution (a `$(`, the first of a pair of backticks) or closes one:
const readMark = (state, at) =>
{
  const char = state.command[at];

  if (char === '`')
  {
    const isClosing = state.isInBackticks;
    state.isInBackticks = !isClosing;

    return { isOpening: !isClosing, isClosing };
  }

  if (char === '(')
  {
    const isOpening = state.command[at - 1] === '$';
    state.parens.push(isOpening);

    return { isOpening, isClosing: false };
  }

  return { isOpening: false, isClosing: char === ')' && state.parens.pop() === true };
};


// The body of each heredoc opened on the line is skipped:
const skipHeredocs = (state) =>
{
  while (state.heredocs.length) state.index = skipHeredoc(state.command, state.index, state.heredocs.shift());
};


/**
 * Reads a blank, which ends the word.
 * @param {object} state The state.
 * @param {number} at The index of the character.
 * @returns {boolean} Whether the character was a blank.
 */
export const readBlank = (state, at) =>
{
  if (!isSpace(state.command[at])) return false;

  endWord(state);
  return true;
};


/**
 * Reads a `#` that starts a word, which comments out the rest of the line.
 * @param {object} state The state.
 * @param {number} at The index of the character.
 * @returns {boolean} Whether the character started a comment.
 */
export const readComment = (state, at) =>
{
  const { command } = state;
  if (command[at] !== '#' || state.hasWord) return false;

  while (state.index < command.length && command[state.index] !== '\n') state.index++;
  return true;
};


/**
 * Reads a character that ends a command (`;`, `|`, a line break, a group brace) or opens or closes a substitution. An
 * opening backtick stays in the word that holds the substitution, marked, and the command goes on after the
 * substitution's own commands.
 * @param {object} state The state.
 * @param {number} at The index of the character.
 * @returns {boolean} Whether the character was one of them.
 */
export const readBreak = (state, at) =>
{
  const char = state.command[at];
  if (!state.syntax.breaks.has(char) && !isGroupBrace(state, char, state.command[at + 1])) return false;

  const { isOpening, isClosing } = readMark(state, at);
  if (isOpening)
  {
    if (char === '`') append(state, char);

    enterSubstitution(state);
  }
  else
  {
    endSegment(state);
    if (isClosing) leaveSubstitution(state);
  }

  if (char === '\n') skipHeredocs(state);
  return true;
};
