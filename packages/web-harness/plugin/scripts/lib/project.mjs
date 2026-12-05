import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { posix } from 'node:path';


export const PROJECT_DIR = '.project';
const NOT_A_REPO_PATTERN = /not a git repository/i;


/**
 * Reads and parses a JSON file. A UTF-8 byte order mark, which PowerShell 5.1 writes, is dropped.
 * @param {string} path The file path.
 * @returns {unknown} The parsed content.
 */
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8').replace(/^﻿/, ''));


/**
 * Runs git in a folder. Messages are forced to English so callers can match them.
 * @param {string[]} args The git arguments.
 * @param {string} cwd The folder to run in.
 * @returns {string} The stdout.
 */
export const git = (args, cwd) => execFileSync('git', args, {
  cwd,
  encoding: 'utf8',
  env: { ...process.env, LC_ALL: 'C' },
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
});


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
