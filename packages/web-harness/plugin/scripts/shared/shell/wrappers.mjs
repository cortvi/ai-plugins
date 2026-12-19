import { programsOf } from './programs.mjs';
import { POSIX, POWERSHELL } from './syntax.mjs';


// The shell that the command after `eval` or `iex` (an alias of `invoke-expression`) is written in:
const EVALS = new Map([
  ['eval', POSIX],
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


// The command string a program hands to another shell, as a list of none or one:
const toShellCommands = ({ name, args }, isSubstitution) =>
{
  if (EVALS.has(name)) return [{ text: args.join(' '), shell: EVALS.get(name), isSubstitution }];

  const program = SHELL_PROGRAMS.get(name);
  const flag = program ? args.findIndex(program.isCommandFlag) : -1;

  return flag === -1 ? [] : [{ text: args.slice(flag + 1).join(' '), shell: program.shell, isSubstitution }];
};


/**
 * The command strings a segment hands to another shell (`bash -c '...'`, `pwsh -Command ...`, `eval ...`, `iex ...`),
 * each with the shell it is written in. It is a substitution when the segment is.
 * @param {string[]} segment The words of one command.
 * @returns {object[]} One `{ text, shell, isSubstitution }` per command string.
 */
export const findShellCommands = (segment) => programsOf(segment).flatMap((program) => toShellCommands(program, segment.isSubstitution));
