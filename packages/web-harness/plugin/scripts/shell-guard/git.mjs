// Git global options that take their value as the next word:
const GIT_VALUE_OPTIONS = new Set(['-c', '-C', '--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env', '--attr-source']);
// The ones that choose the repo, so the branch lookups must repeat them:
const GIT_LOCATION_OPTIONS = new Set(['-C', '--git-dir', '--work-tree']);
const GIT_LOCATION_PREFIXES = ['--git-dir=', '--work-tree='];


/**
 * Skips git's global options and finds the subcommand. Gives it, its arguments and the global options
 * that choose the repo.
 * @param {string[]} args The words after `git`.
 * @returns {{ subcommand: string | undefined, rest: string[], location: string[] }} The parts.
 */
export const parseGit = (args) =>
{
  const location = [];
  let index = 0;
  while (index < args.length && args[index].startsWith('-'))
  {
    const word = args[index];

    if (GIT_LOCATION_OPTIONS.has(word)) location.push(word, args[index + 1] ?? '');
    if (GIT_LOCATION_PREFIXES.some((prefix) => word.startsWith(prefix))) location.push(word);

    index += GIT_VALUE_OPTIONS.has(word) ? 2 : 1;
  }

  return {
    subcommand: args[index],
    rest: args.slice(index + 1),
    location,
  };
};
