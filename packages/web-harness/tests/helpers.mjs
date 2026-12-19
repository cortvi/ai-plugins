import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';


export const PLUGIN_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'plugin');
const SCRIPTS = join(PLUGIN_ROOT, 'scripts');
const TEST_EMAIL = 'dev@example.com';

export const LEAD = 'lead@example.com';
// The config that names the lead developer who approved the files of `APPROVED`; an approval doesn't count without one:
export const LEAD_CONFIG = { leadDeveloper: [LEAD] };
// The lead developer's approval, in the frontmatter of brief.md and harness-fit.md:
export const APPROVED = {
  'approved-by': LEAD,
  'approved': '2026-11-20',
};

const temporaryFolders = [];

// An empty config file stands in for the machine's, which would leak its identity into the tests
// (`os.devNull` is not a path git accepts on Windows):
const emptyConfig = join(realpathSync.native(mkdtempSync(join(tmpdir(), 'web-harness-'))), 'gitconfig');
temporaryFolders.push(dirname(emptyConfig));
writeFileSync(emptyConfig, '');

// The same goes for the user's Claude Code settings, which live in their home folder. It is this process's environment that
// is isolated, so the scripts it spawns and the code it runs in-process (the guards' `decide`) both inherit it:
Object.assign(process.env, {
  GIT_CONFIG_GLOBAL: emptyConfig,
  GIT_CONFIG_NOSYSTEM: '1',
  HOME: dirname(emptyConfig),
  USERPROFILE: dirname(emptyConfig),
});
delete process.env.CLAUDE_CONFIG_DIR;


/**
 * Runs a plugin script as a child process, like Claude Code does.
 * @param {string} script The script path under `plugin/scripts/`, e.g. `shell-guard/index.mjs`, or an absolute one.
 * @param {string} stdin The raw stdin.
 * @param {object} [env] Extra environment variables.
 * @param {string} [cwd] The folder to run it in (default the test's own).
 * @returns {{ status: number, stdout: string, stderr: string }} The result.
 */
export const runScriptRaw = (script, stdin, env = {}, cwd = undefined) =>
{
  const result = spawnSync(process.execPath, [resolve(SCRIPTS, script)], {
    input: stdin,
    encoding: 'utf8',
    cwd,
    env: { ...process.env, CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT, ...env },
  });

  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
};


/**
 * Runs a plugin script with a JSON input and parses what it printed.
 * @param {string} script The script path under `plugin/scripts/`.
 * @param {object} input The hook input.
 * @param {object} [env] Extra environment variables.
 * @returns {{ status: number, stderr: string, output: object | null }} The result; `output` is the parsed stdout.
 */
export const runScript = (script, input, env = {}) =>
{
  const result = runScriptRaw(script, JSON.stringify(input), env);

  return {
    status: result.status,
    stderr: result.stderr,
    output: result.stdout ? JSON.parse(result.stdout) : null,
  };
};


/**
 * Gives the permission decision of a PreToolUse result.
 * @param {{ output: object | null }} result The result of `runScript`.
 * @returns {string | null} `deny`, `ask`, or null when the hook made no decision.
 */
export const decisionOf = (result) => result.output?.hookSpecificOutput?.permissionDecision ?? null;


/**
 * Gives the reason of a PreToolUse result.
 * @param {{ output: object | null }} result The result of `runScript`.
 * @returns {string} The reason, or an empty string.
 */
export const reasonOf = (result) => result.output?.hookSpecificOutput?.permissionDecisionReason ?? '';


/**
 * Builds the hook input of a PreToolUse event.
 * @param {object} toolInput The tool's input, e.g. `{ command }` or `{ file_path }`.
 * @param {object} [options] The rest of the event.
 * @param {string} options.cwd The session's working directory.
 * @param {string} [options.tool] The tool name (default `Bash`).
 * @param {string} [options.mode] The permission mode.
 * @returns {object} The hook input.
 */
export const toPreToolUse = (toolInput, { cwd, tool = 'Bash', mode = undefined }) => ({
  cwd,
  hook_event_name: 'PreToolUse',
  tool_name: tool,
  tool_input: toolInput,
  permission_mode: mode,
});


/**
 * Fails on each subject a guard lets through. A guard's `decide` gives the reason it stops a call, whether it asks or denies, or null.
 * @param {(input: object) => string | null} decide The guard's decision.
 * @param {(subject: string) => object} toInput Builds the hook input of a subject: a command, a path.
 * @param {string[]} subjects What to decide on.
 * @param {RegExp} pattern What each reason matches.
 */
export const assertBlocked = (decide, toInput, subjects, pattern) =>
{
  for (const subject of subjects)
  {
    const reason = decide(toInput(subject));

    assert.notEqual(reason, null, `${subject} was allowed`);
    assert.match(reason, pattern, subject);
  }
};


/**
 * Fails on each subject a guard stops.
 * @param {(input: object) => string | null} decide The guard's decision.
 * @param {(subject: string) => object} toInput Builds the hook input of a subject: a command, a path.
 * @param {string[]} subjects What to decide on.
 */
export const assertAllowed = (decide, toInput, subjects) =>
{
  for (const subject of subjects)
  {
    const reason = decide(toInput(subject));

    assert.equal(reason, null, `${subject} -> ${reason}`);
  }
};


/**
 * Runs git in a folder with a fixed identity.
 * @param {string} cwd The folder.
 * @param {string[]} args The git arguments.
 * @returns {string} The stdout.
 */
export const git = (cwd, args) => execFileSync(
  'git',
  ['-c', 'user.name=Test', '-c', `user.email=${TEST_EMAIL}`, ...args],
  { cwd, encoding: 'utf8' },
);


/**
 * Writes a file, creating its folders.
 * @param {string} path The file path.
 * @param {string} content The content.
 */
export const writeFile = (path, content = '') =>
{
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};


/**
 * Gives the text of a plugin file with `\n` line endings, whatever the checkout's.
 * @param {...string} parts The path under `plugin/`, e.g. `'skills', 'kickoff', 'write-brief.md'`.
 * @returns {string} The text.
 */
export const readText = (...parts) => readFileSync(join(PLUGIN_ROOT, ...parts), 'utf8').replace(/\r\n/g, '\n');


/**
 * Gives the text of a Markdown file with flat frontmatter, e.g. a kickoff file with its approval.
 * @param {object} fields The frontmatter fields; one whose value is undefined is left out.
 * @param {string} [body] The text after the frontmatter.
 * @returns {string} The file text.
 */
export const entryText = (fields, body = '') => [
  '---',
  ...Object.entries(fields).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}: ${value}`),
  '---',
  '',
  body,
  '',
].join('\n');


/**
 * Creates a temporary folder that `cleanup` removes. Its path is the real one, as git reports it.
 * @returns {string} The folder.
 */
export const makeFolder = () =>
{
  const folder = realpathSync.native(mkdtempSync(join(tmpdir(), 'web-harness-')));
  temporaryFolders.push(folder);

  return folder;
};


/**
 * Creates a temporary git repo with one commit, or none.
 * @param {object} [options] What to put in it.
 * @param {boolean} [options.hasProject] Create `.project/` (default true).
 * @param {string | null} [options.email] The local `user.email` (default a test one, null for none).
 * @param {object} [options.config] Content of `.project/config.json`.
 * @param {boolean} [options.initialCommit] Commit a brief and a README (default true). Without it the repo has no history and `.project/` holds only the config.
 * @returns {string} The repo root.
 */
export const makeRepo = ({ hasProject = true, email = TEST_EMAIL, config = null, initialCommit = true } = {}) =>
{
  const root = makeFolder();
  git(root, ['init', '--quiet', '--initial-branch=main']);
  if (email) git(root, ['config', 'user.email', email]);
  if (hasProject) mkdirSync(join(root, '.project'));
  if (config) writeFile(join(root, '.project', 'config.json'), JSON.stringify(config));
  if (!initialCommit) return root;

  if (hasProject) writeFile(join(root, '.project', 'brief.md'), '# Brief\n');
  writeFile(join(root, 'README.md'), '# Test\n');
  git(root, ['add', '-A']);
  git(root, ['commit', '--quiet', '-m', 'init']);

  return root;
};


// Folders are removed when the process ends, so test files can share one process:
process.on('exit', () =>
{
  for (const folder of temporaryFolders) rmSync(folder, { recursive: true, force: true });
});
