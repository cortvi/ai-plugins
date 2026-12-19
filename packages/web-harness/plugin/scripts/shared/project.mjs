import { existsSync, statSync } from 'node:fs';
import { dirname, posix, resolve } from 'node:path';
import { PROJECT_DIR } from './constants.mjs';
import { git } from './git.mjs';


const NOT_A_REPO_PATTERN = /not a git repository/i;


/**
 * Turns a path into a forward-slash form without `.` or `..` segments, keeping a UNC prefix.
 * @param {string} value The path, with either kind of slash.
 * @returns {string} The normalized path, without a trailing slash.
 */
export const normalizePath = (value) =>
{
  const slashed = value.replace(/\\/g, '/');
  const normalized = posix.normalize(slashed);
  const prefixed = slashed.startsWith('//') ? `/${normalized}` : normalized;

  return prefixed.length > 1 ? prefixed.replace(/\/$/, '') : prefixed;
};


/**
 * Finds the project root: `git rev-parse --show-toplevel` run in the hook's `cwd`.
 * @param {string} cwd The hook input's `cwd`.
 * @returns {string | null} The normalized root, or null outside a git work tree.
 */
export const findRoot = (cwd) =>
{
  try {
    return normalizePath(git(['rev-parse', '--show-toplevel'], cwd).trim());
  }
  catch (error) {
    // Any other git failure (missing git, dubious ownership) must not read as "no project":
    if (NOT_A_REPO_PATTERN.test(String(error.stderr))) return null;

    throw error;
  }
};


/**
 * Tells whether the project root holds a `.project/` folder.
 * @param {string} root The project root.
 * @returns {boolean} True when the harness is initialised.
 */
export const hasProject = (root) => statSync(`${root}/${PROJECT_DIR}`, { throwIfNoEntry: false })?.isDirectory() === true;


// The root of the project `folder` is in: the nearest of it and its parents that holds a `.git` (a folder, or a file in a
// worktree or a submodule), when that holds `.project/` too; null when there is no such repo root:
const findProjectAbove = (folder) =>
{
  if (existsSync(`${folder}/.git`)) return hasProject(folder) ? folder : null;

  const parent = dirname(folder);
  return parent === folder ? null : findProjectAbove(parent);
};


/**
 * Finds the root of the project a folder is in, without spawning git: most edits are in projects without the harness, and the hook runs on every one.
 * @param {string} folder The folder; it may not exist yet, as for a file a Write creates in a new folder.
 * @returns {string | null} The normalized root, or null when the folder is not in a git work tree whose root holds `.project/`.
 */
export const findProject = (folder) =>
{
  const root = findProjectAbove(resolve(folder));

  return root === null ? null : normalizePath(root);
};
