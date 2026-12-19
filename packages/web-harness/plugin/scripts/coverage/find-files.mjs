// Finding the test files.

import { existsSync } from 'node:fs';
import { fail } from '../shared/cli.mjs';
import { tryGit } from '../shared/git.mjs';
import { byText } from '../shared/sort.mjs';


const TEST_FILE_PATTERN = /\.(test|spec)\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
// What git lists, so it does not list every file of the repo: the regular expression above stays the exact check:
const TEST_FILE_PATHSPECS = [':(glob)**/*.test.*', ':(glob)**/*.spec.*'];
// Git leaves out what is ignored; these are skipped even when they are not:
const SKIPPED_DIRS = new Set(['node_modules', '.nuxt', '.output', 'dist']);


// The tracked and untracked files that git does not ignore, so `coverage/`, `.turbo/` and the like are never read.
// A file deleted from the working tree stays tracked until the deletion is staged:
export const findTestFiles = () =>
{
  const listed = tryGit(['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...TEST_FILE_PATHSPECS]);
  if (listed === null) fail('coverage', 'could not list the files with git.');

  return [...new Set(listed.split('\0'))]
    .filter((path) => TEST_FILE_PATTERN.test(path) && !path.split('/').some((part) => SKIPPED_DIRS.has(part)) && existsSync(path))
    .sort(byText);
};
