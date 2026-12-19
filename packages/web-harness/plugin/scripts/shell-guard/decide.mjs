import { getCwd } from '../shared/hook.mjs';
import { getCommand, getShell } from '../shared/shell/input.mjs';
import { parseCommand } from '../shared/shell/parse.mjs';
import { programsOf } from '../shared/shell/programs.mjs';
import { checkEnvFile } from './env-files.mjs';
import { parseGit } from './git.mjs';
import { checkPush } from './push.mjs';


const checkSegment = (segment, cwd) =>
{
  for (const { name, args } of programsOf(segment))
  {
    if (name !== 'git') continue;

    const parsed = parseGit(args);
    const reason = parsed.subcommand === 'push' && checkPush(parsed, cwd, segment.hasDirectoryChange);
    if (reason) return reason;
  }

  return checkEnvFile(segment);
};


/**
 * Decides on a Bash or PowerShell tool call. Throws when the input is not one the guard can read, so the hook fails closed.
 * @param {object} input The hook input.
 * @returns {string | null} The reason to deny the call, or null to leave it to the permissions.
 */
export const decide = (input) =>
{
  const cwd = getCwd(input);
  const segments = parseCommand(getCommand(input), getShell(input));

  return segments.map((segment) => checkSegment(segment, cwd)).find(Boolean) ?? null;
};
