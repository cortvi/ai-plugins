import { normalizePath } from '../project.mjs';


// PowerShell's aliases, by the cmdlet they stand for. Several are the names of the POSIX tools (`rm`, `ls`, `echo`), which
// count as the same command: a table of commands lists the canonical names only:
const ALIASES = new Map([
  ['copy', 'copy-item'], ['cp', 'copy-item'], ['cpi', 'copy-item'],
  ['move', 'move-item'], ['mv', 'move-item'], ['mi', 'move-item'],
  ['del', 'remove-item'], ['erase', 'remove-item'], ['ri', 'remove-item'], ['rm', 'remove-item'],
  ['ni', 'new-item'],
  ['dir', 'get-childitem'], ['gci', 'get-childitem'], ['ls', 'get-childitem'],
  ['echo', 'write-output'], ['write', 'write-output'],
  ['cd', 'set-location'], ['chdir', 'set-location'], ['sl', 'set-location'],
  ['pushd', 'push-location'], ['popd', 'pop-location'],
  ['iex', 'invoke-expression'],
]);

// What can come before the program of a command: `NAME=value`, and the runners of packages (`pnpm exec dotenv`):
const ASSIGNMENT_PATTERN = /^\w+=/;
const PACKAGE_RUNNERS = new Set(['npx', 'pnpx', 'bunx', 'pnpm', 'yarn', 'npm', 'exec', 'dlx']);

// `node_modules/<package>/bin/`: the path a CLI is run by through `node`:
const BIN_PATH_PATTERN = /node_modules\/(@[^/]+\/[^/]+|[^/]+)\/bin\//;
// The version of a package (`sanity@latest`); the `@` of a scope is not one:
const VERSION_PATTERN = /(?<=.)@[^@/]*$/;


/**
 * Gives the lowercase name of a command word: no folder, no `.exe`-like extension, a PowerShell alias as its cmdlet.
 * @param {string} word A command word such as `/usr/bin/git`, `Git.exe` or `del`.
 * @returns {string} The name, e.g. `git` or `remove-item`.
 */
export const commandName = (word) =>
{
  const name = word.split(/[\\/]/).pop().toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');

  return ALIASES.get(name) ?? name;
};


// The package a word names, for the tools that run as one: `npx sanity@latest`, `./node_modules/.bin/sanity` and
// `node_modules/sanity/bin/sanity.js` all name `sanity`, and `@sanity/cli@3.0.0` names `@sanity/cli`:
const packageName = (word) =>
{
  const binPackage = BIN_PATH_PATTERN.exec(normalizePath(word))?.[1];
  const bare = word.replace(VERSION_PATTERN, '');

  return binPackage ?? (bare.startsWith('@') ? bare : commandName(bare));
};


/**
 * The programs a segment names, in order, each with the words after it. Any word can be the program of a command (a
 * wrapper such as `sudo` or `xargs` runs the one after it), so each is read as one; but `NAME=value` assignments and
 * the runners of packages (`npx`, `pnpm exec`, ...) never are, so the first of the list is the command the segment runs.
 * @param {string[]} segment The words of one command.
 * @param {object} [options] How to read a word.
 * @param {boolean} [options.packages] Read a word as the package it names, for the tools that run as one: a `@version`
 * and a `node_modules/<package>/bin/` path are resolved (default false: a word is a command, as `commandName` gives it).
 * @returns {{ name: string, args: string[] }[]} One program per word: its canonical name and the words after it.
 */
export const programsOf = (segment, { packages = false } = {}) => segment.flatMap((word, index) =>
{
  if (ASSIGNMENT_PATTERN.test(word)) return [];

  const name = packages ? packageName(word) : commandName(word);

  return PACKAGE_RUNNERS.has(name) ? [] : [{ name, args: segment.slice(index + 1) }];
});
