import { isAbsolute } from 'node:path';
import { PROJECT_DIR } from '../shared/constants.mjs';
import { normalizePath } from '../shared/project.mjs';


// What stays open while the kickoff is pending: the setup files, so `/init-harness` and `/kickoff` can write them:
const OPEN_FOLDERS = [PROJECT_DIR, '.claude'];
const OPEN_FILES = ['CLAUDE.md', '.gitignore', 'package.json'];


// Windows paths differ in case only, so they compare folded:
const fold = (path) => (process.platform === 'win32' ? path.toLowerCase() : path);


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

  return normalizePath(isAbsolute(path) ? path : `${cwd}/${path}`);
};


/**
 * Gives a path relative to the project root.
 * @param {string} root The normalized project root.
 * @param {string} target The normalized path.
 * @returns {string | null} The relative path, or null when the target is not under the root.
 */
export const relativeTo = (root, target) =>
{
  const prefix = `${fold(root)}/`;
  return fold(target).startsWith(prefix) ? target.slice(prefix.length) : null;
};


/**
 * Tells whether a path stays open before the kickoff is approved.
 * @param {string} relative The path from the project root.
 * @returns {boolean} True for anything under `.project/` or `.claude/`, and the root `CLAUDE.md`, `.gitignore` and `package.json`.
 */
export const isOpen = (relative) =>
{
  const folded = fold(relative);

  return OPEN_FILES.some((file) => folded === fold(file)) || OPEN_FOLDERS.some((folder) => folded.startsWith(`${fold(folder)}/`));
};
