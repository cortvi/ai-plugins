import { changesDirectory } from './directory.mjs';
import { POSIX } from './syntax.mjs';
import { tokenize } from './tokenize.mjs';
import { findShellCommands } from './wrappers.mjs';


const MAX_NESTING = 5;


// The segments of a command line and of the commands inside it. `isSubstitution` is whether the command is itself inside a substitution:
const readSegments = (command, shell, depth, isSubstitution) =>
{
  if (depth > MAX_NESTING) throw new Error('The command nests shells too deeply to check');

  const { segments, nested } = tokenize(command, shell);
  for (const segment of segments) segment.isSubstitution ||= isSubstitution;

  const inner = [...nested, ...segments.flatMap(findShellCommands)];

  return [...segments, ...inner.flatMap((item) => readSegments(item.text, item.shell, depth + 1, item.isSubstitution))];
};


/**
 * Splits a Bash or PowerShell command line into the commands it runs, as lists of words. Splits on
 * `;`, `&`, `&&`, `|`, `||`, newlines, parentheses, backticks (Bash) and braces outside quotes; removes
 * quotes and comments; ignores heredoc bodies, here-strings and redirect targets; and also returns the commands
 * inside `bash -c`, `pwsh -Command`, `eval`, `iex` and the `$(...)` of double-quoted strings. Each is read
 * in the shell it is written in.
 * @param {string} command The command line.
 * @param {string} [shell] The shell it is written in, as `getShell` gives it (default Bash).
 * @returns {string[][]} One list of words per command. A list has `isSubstitution` set when the command runs inside
 * a `$(...)` or backticks, so its output is consumed by another command, and `hasDirectoryChange` set (the same
 * on every list) when any command of the line changes the working folder.
 */
export const parseCommand = (command, shell = POSIX) =>
{
  const segments = readSegments(command, shell, 0, false);
  const hasDirectoryChange = segments.some(changesDirectory);

  for (const segment of segments) segment.hasDirectoryChange = hasDirectoryChange;

  return segments;
};
