import { deny, getCwd, readInput, run } from '../shared/hook.mjs';
import { getCommand, getShell } from '../shared/shell/input.mjs';
import { parseCommand } from '../shared/shell/parse.mjs';
import { commandName } from '../shared/shell/programs.mjs';
import { checkEnvFile } from './env-files.mjs';
import { parseGit } from './git.mjs';
import { checkPush } from './push.mjs';


const DIRECTORY_COMMANDS = new Set(['cd', 'chdir', 'pushd', 'popd', 'set-location', 'sl']);


const checkSegment = (segment, cwd, hasDirectoryChange) =>
{
  for (const [index, word] of segment.entries())
  {
    if (commandName(word) !== 'git') continue;

    const parsed = parseGit(segment.slice(index + 1));
    const reason = parsed.subcommand === 'push' && checkPush(parsed, cwd, hasDirectoryChange);
    if (reason) return reason;
  }

  return checkEnvFile(segment);
};


run(async () =>
{
  const input = await readInput();
  const cwd = getCwd(input);
  const segments = parseCommand(getCommand(input), getShell(input));
  const hasDirectoryChange = segments.some(([first]) => DIRECTORY_COMMANDS.has(commandName(first)));
  const reason = segments.map((segment) => checkSegment(segment, cwd, hasDirectoryChange)).find(Boolean);

  if (reason) deny(reason);
});
