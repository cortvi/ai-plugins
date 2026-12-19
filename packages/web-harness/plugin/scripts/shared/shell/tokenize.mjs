import { readBlank, readBreak, readComment } from './breaks.mjs';
import { readEscape, readHereWord, readQuoted, readQuoteStart } from './quotes.mjs';
import { readAmpersand, readInputRedirect, readOutputRedirect } from './redirects.mjs';
import { append, createState, finish } from './state.mjs';


// The readers of a character, in the order they are tried. Each gives whether it took the character; one that
// no reader takes belongs to the word:
const READERS = [
  readQuoted,
  readQuoteStart,
  readHereWord,
  readEscape,
  readComment,
  readBlank,
  readBreak,
  readAmpersand,
  readOutputRedirect,
  readInputRedirect,
];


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
  const state = createState(command, shell);

  while (state.index < command.length)
  {
    const at = state.index++;
    if (!READERS.some((read) => read(state, at))) append(state, command[at]);
  }

  return finish(state);
};
