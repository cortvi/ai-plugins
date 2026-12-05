import { POSIX, POWERSHELL } from './syntax.mjs';


// The shell that the command after `eval` or `iex` is written in:
const EVALS = new Map([
  ['eval', POSIX],
  ['iex', POWERSHELL],
  ['invoke-expression', POWERSHELL],
]);

const isPosixFlag = (arg) => /^-[a-z]*c$/i.test(arg);
// PowerShell takes any prefix of `-Command`:
const isPowerShellFlag = (arg) => /^-[a-z]+$/i.test(arg) && 'command'.startsWith(arg.slice(1).toLowerCase());
const isCmdFlag = (arg) => /^\/[ck]$/i.test(arg);

// The programs that run a command string, with the shell that string is written in and the flag that introduces it.
// `cmd` reads backslashes as path separators, like PowerShell:
const SHELL_PROGRAMS = new Map([
  ...['bash', 'sh', 'zsh', 'dash', 'ksh'].map((name) => [name, { shell: POSIX, isCommandFlag: isPosixFlag }]),
  ...['pwsh', 'powershell'].map((name) => [name, { shell: POWERSHELL, isCommandFlag: isPowerShellFlag }]),
  ['cmd', { shell: POWERSHELL, isCommandFlag: isCmdFlag }],
]);


/**
 * Gives the lowercase name of a command word: no folder, no `.exe`-like extension.
 * @param {string} word A command word such as `/usr/bin/git` or `Git.exe`.
 * @returns {string} The name, e.g. `git`.
 */
export const commandName = (word) => word.split(/[\\/]/).pop().toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');


/**
 * The command strings a segment hands to another shell (`bash -c '...'`, `pwsh -Command ...`, `eval ...`, `iex ...`),
 * each with the shell it is written in. It is a substitution when the segment is.
 * @param {string[]} segment The words of one command.
 * @returns {object[]} One `{ text, shell, isSubstitution }` per command string.
 */
export const findShellCommands = (segment) =>
{
  const commands = [];
  const { isSubstitution } = segment;

  segment.forEach((word, position) =>
  {
    const name = commandName(word);
    const rest = segment.slice(position + 1);

    if (EVALS.has(name)) commands.push({ text: rest.join(' '), shell: EVALS.get(name), isSubstitution });

    const program = SHELL_PROGRAMS.get(name);
    if (!program) return;

    const flag = rest.findIndex(program.isCommandFlag);
    if (flag !== -1) commands.push({ text: rest.slice(flag + 1).join(' '), shell: program.shell, isSubstitution });
  });

  return commands;
};
