import { findShellCommands } from './programs.mjs';
import { POSIX } from './syntax.mjs';
import { tokenize } from './tokenize.mjs';


const MAX_NESTING = 5;


/**
 * Splits a Bash or PowerShell command line into the commands it runs, as lists of words. Splits on
 * `;`, `&`, `&&`, `|`, `||`, newlines, parentheses, backticks (Bash) and braces outside quotes; removes
 * quotes and comments; ignores heredoc bodies, here-strings and redirect targets; and also returns the commands
 * inside `bash -c`, `pwsh -Command`, `eval`, `iex` and the `$(...)` of double-quoted strings. Each is read
 * in the shell it is written in.
 * @param {string} command The command line.
 * @param {string} [shell] The shell it is written in, as `getShell` gives it (default Bash).
 * @param {number} [depth] The nesting level, for internal use.
 * @param {boolean} [isSubstitution] Whether the command is itself inside a substitution, for internal use.
 * @returns {string[][]} One list of words per command. A list has `isSubstitution` set when the command runs inside
 * a `$(...)` or backticks, so its output is consumed by another command.
 */
export const parseCommand = (command, shell = POSIX, depth = 0, isSubstitution = false) =>
{
  if (depth > MAX_NESTING) throw new Error('The command nests shells too deeply to check');

  const { segments, nested } = tokenize(command, shell);
  for (const segment of segments) segment.isSubstitution ||= isSubstitution;

  const inner = [...nested, ...segments.flatMap(findShellCommands)];

  return [...segments, ...inner.flatMap((item) => parseCommand(item.text, item.shell, depth + 1, item.isSubstitution))];
};
