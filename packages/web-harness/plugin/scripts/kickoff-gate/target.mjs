import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { PROJECT_DIR } from '../shared/constants.mjs';
import { normalizePath } from '../shared/project.mjs';


// Windows paths differ in case only, so they compare folded:
const fold = (path) => (process.platform === 'win32' ? path.toLowerCase() : path);

// The real path of a path that may not exist yet: its nearest existing folder with symlinks, junctions and subst drives
// resolved, as git resolves the root, then the rest:
const toRealPath = (path) =>
{
  if (existsSync(path)) return normalizePath(realpathSync.native(path));

  const parent = dirname(path);
  return parent === path ? path : `${toRealPath(parent)}/${basename(path)}`;
};

// What stays open while the kickoff is pending: the setup files, so `/init-harness` and `/kickoff` can write them:
const OPEN_FOLDERS = [PROJECT_DIR, '.claude'].map((folder) => `${fold(folder)}/`);
const OPEN_FILES = ['CLAUDE.md', '.gitignore', 'package.json'].map(fold);


/**
 * Reads the path a Write, Edit or NotebookEdit call changes, normalized and absolute.
 * @param {object} input The hook input.
 * @param {string} cwd The input's working directory.
 * @returns {string} The path, resolved against `cwd` when relative.
 */
export const getTarget = (input, cwd) =>
{
  const { file_path: filePath, notebook_path: notebookPath } = input.tool_input ?? {};
  const path = filePath ?? notebookPath;
  if (typeof path !== 'string' || !path) throw new Error('The tool input has no file path');

  return normalizePath(resolve(cwd, path));
};


/**
 * Gives a path relative to the project root, both compared as real paths.
 * @param {string} root The normalized project root.
 * @param {string} target The normalized path.
 * @returns {string | null} The relative path, folded to lower case on Windows; null when the target is not under the root.
 */
export const relativeTo = (root, target) =>
{
  const prefix = `${fold(toRealPath(root))}/`;
  const folded = fold(toRealPath(target));

  return folded.startsWith(prefix) ? folded.slice(prefix.length) : null;
};


/**
 * Tells whether a path stays open before the kickoff is approved.
 * @param {string} relative The path from the project root, as `relativeTo` gives it.
 * @returns {boolean} True when the path is a setup file.
 */
export const isOpen = (relative) => OPEN_FILES.includes(relative) || OPEN_FOLDERS.some((folder) => relative.startsWith(folder));
