import { programsOf } from '../shared/shell/programs.mjs';
import { parseGit } from './git.mjs';
import { GLOB_PATTERN, toGlobPattern } from './glob.mjs';


// The env files: `.env`, `.env.*` and `.envrc`, and what a glob that starts with a dot is matched against (a glob that starts
// with a wildcard can't match a dotfile, as in the shells). `.env.example` is the one that is meant to be read:
const ENV_NAME_PATTERN = /^(\.env(\..+)?|\.envrc)$/;
const ENV_NAMES = ['.env', '.env.local', '.envrc'];
const ENV_EXAMPLE = '.env.example';
const ENV_FILE_FLAG = '--env-file';
// Commands that name an env file without printing it: they copy, move, remove, create or list it, or load it into a program.
// The names are the canonical ones, so `cp`, `copy` and `cpi` are all `copy-item`. None counts inside a substitution,
// where the output is read by another command:
const ENV_SAFE_COMMANDS = new Set([
  'touch', 'dotenv', 'dotenv-cli',
  'copy-item', 'move-item', 'remove-item', 'new-item', 'get-childitem', 'test-path', 'write-output', 'write-host',
]);
const ENV_SAFE_GIT_SUBCOMMANDS = new Set(['status', 'add', 'rm', 'mv', 'check-ignore', 'ls-files']);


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

  const [command] = programsOf(segment);
  if (!command) return false;
  if (command.name !== 'git') return ENV_SAFE_COMMANDS.has(command.name);

  return ENV_SAFE_GIT_SUBCOMMANDS.has(parseGit(command.args).subcommand);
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
