import { POSIX, POWERSHELL } from './syntax.mjs';


/**
 * Reads the command string of a Bash or PowerShell tool input.
 * @param {object} input The hook input.
 * @returns {string} The command.
 */
export const getCommand = (input) =>
{
  const command = input.tool_input?.command;
  if (typeof command !== 'string') throw new Error('The tool input has no command string');

  return command;
};


/**
 * Tells which shell a Bash or PowerShell tool input is written in.
 * @param {object} input The hook input.
 * @returns {string} The shell to give `parseCommand`: PowerShell for the PowerShell tool, Bash for any other.
 */
export const getShell = (input) => (input.tool_name === 'PowerShell' ? POWERSHELL : POSIX);
