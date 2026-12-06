import { statSync } from 'node:fs';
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


// Tells whether `folder` or one of its parents holds a `.project/` folder, without spawning git:
const hasProjectAbove = (folder) =>
{
  if (hasProject(folder)) return true;

  const parent = dirname(folder);
  return parent !== folder && hasProjectAbove(parent);
};


/**
 * Finds the root of the project the hook's `cwd` is in. Most edits are in projects without the harness, so a `cwd` with no `.project/` above it costs no git call.
 * @param {string} cwd The hook input's `cwd`.
 * @returns {string | null} The normalized root, or null when `cwd` is not in a git work tree whose root holds `.project/`.
 */
export const findProject = (cwd) =>
{
  if (!hasProjectAbove(resolve(cwd))) return null;

  const root = findRoot(cwd);
  return root !== null && hasProject(root) ? root : null;
};
