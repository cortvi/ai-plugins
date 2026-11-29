import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { posix } from 'node:path';


export const PROJECT_DIR = '.project';
const EXIT_FAILURE = 2;
const NOT_A_REPO_PATTERN = /not a git repository/i;


/**
 * Runs a hook's main function. Any error, uncaught ones included, goes to stderr and exits 2, so the hook fails closed.
 * @param {() => Promise<void> | void} main The hook body.
 * @returns {Promise<void>} Resolves when the hook body is done.
 */
export const run = async (main) =>
{
  const fail = (error) =>
  {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`web-agentic-harness hook error: ${message}\n`, () => process.exit(EXIT_FAILURE));
  };

  process.on('uncaughtException', fail);
  process.on('unhandledRejection', fail);

  try {
    await main();
  }
  catch (error) {
    fail(error);
  }
};


/**
 * Reads and parses the hook JSON from stdin.
 * @returns {Promise<object>} The hook input.
 */
export const readInput = async () =>
{
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);

  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (typeof input !== 'object' || input === null) throw new Error('The hook input is not a JSON object');

  return input;
};


/**
 * Gives the working directory of a hook input.
 * @param {object} input The hook input.
 * @returns {string} Its `cwd`, or the process one when missing.
 */
export const getCwd = (input) => input.cwd ?? process.cwd();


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


/**
 * Writes a hook's JSON output to stdout.
 * @param {object} output The output object.
 */
export const emit = (output) =>
{
  process.stdout.write(JSON.stringify(output));
};


const decide = (permissionDecision, permissionDecisionReason) =>
{
  emit({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision,
      permissionDecisionReason,
    },
  });
};


/**
 * Denies a tool call through the PreToolUse JSON output.
 * @param {string} reason The reason, shown to Claude.
 */
export const deny = (reason) => decide('deny', reason);


/**
 * Sends a tool call to the user's permission prompt through the PreToolUse JSON output.
 * @param {string} reason The reason, shown to the user in the prompt.
 */
export const ask = (reason) => decide('ask', reason);
