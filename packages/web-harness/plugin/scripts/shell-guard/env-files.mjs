import { commandName } from '../shared/shell/programs.mjs';
import { parseGit } from './git.mjs';
import { GLOB_PATTERN, toGlobPattern } from './glob.mjs';


// The env files: `.env`, `.env.*` and `.envrc`, and what a glob that starts with a dot is matched against (a glob that starts
// with a wildcard can't match a dotfile, as in the shells). `.env.example` is the one that is meant to be read:
const ENV_NAME_PATTERN = /^(\.env(\..+)?|\.envrc)$/;
const ENV_NAMES = ['.env', '.env.local', '.envrc'];
const ENV_EXAMPLE = '.env.example';
const ENV_FILE_FLAG = '--env-file';
// Commands that name an env file without printing it: they copy, move, remove, create or list it, or load it into a program.
// The PowerShell ones come with their aliases. None counts inside a substitution, where the output is read by another command:
const ENV_SAFE_COMMANDS = new Set([
  'cp', 'mv', 'rm', 'touch', 'ls', 'echo', 'dotenv', 'dotenv-cli',
  'copy-item', 'copy', 'cpi', 'move-item', 'move', 'mi', 'remove-item', 'del', 'erase', 'ri', 'new-item', 'ni',
  'get-childitem', 'dir', 'gci', 'test-path', 'write-output', 'write-host', 'write',
]);
const ENV_SAFE_GIT_SUBCOMMANDS = new Set(['status', 'add', 'rm', 'mv', 'check-ignore', 'ls-files']);
// What can come before the command of a segment: `NAME=value` and the runners of packages (`pnpm exec dotenv`):
const ASSIGNMENT_PATTERN = /^\w+=/;
const PACKAGE_RUNNERS = new Set(['npx', 'pnpx', 'bunx', 'pnpm', 'yarn', 'npm', 'exec', 'dlx']);


const ENV_REASON = 'Reading .env files through the shell is blocked. Ask the developer for the value, or read .env.example for the variable names.';


const isEnvName = (name) =>
{
  if (name === ENV_EXAMPLE) return false;
  if (ENV_NAME_PATTERN.test(name)) return true;

  return name.startsWith('.') && GLOB_PATTERN.test(name) && ENV_NAMES.some((envName) => toGlobPattern(name).test(envName));
};


// A word names an env file when its last path part is one, or a glob that can match one. The part after `=` or `:` counts too
// (`--dotenv=.env`, `HEAD:.env`):
const isEnvFile = (word) => [word, word.split(/[=:]/).pop()].some((candidate) => isEnvName(candidate.split(/[\\/]/).pop().toLowerCase()));


// Whether the command of a segment names an env file without printing it:
const isEnvSafe = (segment) =>
{
  if (segment.isSubstitution) return false;

  const start = segment.findIndex((word) => !ASSIGNMENT_PATTERN.test(word) && !PACKAGE_RUNNERS.has(commandName(word)));
  if (start === -1) return false;

  const name = commandName(segment[start]);
  if (name !== 'git') return ENV_SAFE_COMMANDS.has(name);

  return ENV_SAFE_GIT_SUBCOMMANDS.has(parseGit(segment.slice(start + 1)).subcommand);
};


/**
 * Gives the reason a command is refused for naming an env file, or null.
 * @param {string[]} segment The words of one command.
 * @returns {string | null} The reason.
 */
export const checkEnvFile = (segment) =>
{
  // `--env-file .env` and `--env-file=.env` hand the file to a program that loads it:
  const words = segment.filter((word, index) => segment[index - 1] !== ENV_FILE_FLAG && !word.startsWith(`${ENV_FILE_FLAG}=`));

  return words.some(isEnvFile) && !isEnvSafe(segment) ? ENV_REASON : null;
};
