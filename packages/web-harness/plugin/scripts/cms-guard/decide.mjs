import { getCwd } from '../shared/hook.mjs';
import { findProject } from '../shared/project.mjs';
import { getCommand, getShell } from '../shared/shell/input.mjs';
import { parseCommand } from '../shared/shell/parse.mjs';
import { programsOf } from '../shared/shell/programs.mjs';
import { readProtected } from './protected.mjs';
import { MENTIONS_TOOL, findTool } from './tools.mjs';


const checkSegment = (segment, protectedNames) =>
{
  for (const { name, args } of programsOf(segment, { packages: true }))
  {
    const tool = findTool(name);
    const reason = tool?.check(args, protectedNames, tool.valueFlags);
    if (reason) return reason;
  }

  return null;
};


/**
 * Decides on a Bash or PowerShell tool call. Throws when the input is not one the guard can read, or the project's config is not valid, so the hook fails closed.
 * @param {object} input The hook input.
 * @returns {string | null} The reason to ask about the call, or deny it in a session that skips permission prompts; null to leave it to the permissions.
 */
export const decide = (input) =>
{
  const command = getCommand(input);

  // Most commands have nothing to do with a CMS; skip the project lookup for them:
  if (!MENTIONS_TOOL.test(command)) return null;

  const root = findProject(getCwd(input));
  if (!root) return null;

  const protectedNames = readProtected(root);

  return parseCommand(command, getShell(input)).map((segment) => checkSegment(segment, protectedNames)).find(Boolean) ?? null;
};
