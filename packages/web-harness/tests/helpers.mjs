import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';


export const PLUGIN_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'plugin');
const SCRIPTS = join(PLUGIN_ROOT, 'scripts');
const TEST_EMAIL = 'dev@example.com';

export const LEAD = 'lead@example.com';
// The config that names the lead developer who approved the files of `APPROVED`; an approval doesn't count without one:
export const LEAD_CONFIG = { leadDeveloper: LEAD };
// The lead developer's approval, in the frontmatter of brief.md and harness-remodel.md:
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

// The same goes for the user's Claude Code settings, which live in their home folder:
const ISOLATED_ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: emptyConfig,
  GIT_CONFIG_NOSYSTEM: '1',
  HOME: dirname(emptyConfig),
  USERPROFILE: dirname(emptyConfig),
};
delete ISOLATED_ENV.CLAUDE_CONFIG_DIR;


/**
 * Runs a plugin script as a child process, like Claude Code does.
 * @param {string} script The script path under `plugin/scripts/`, e.g. `shell-guard/index.mjs`, or an absolute one.
 * @param {string} stdin The raw stdin.
 * @param {object} [env] Extra environment variables.
 * @returns {{ status: number, stdout: string, stderr: string }} The result.
 */
export const runScriptRaw = (script, stdin, env = {}) =>
{
  const result = spawnSync(process.execPath, [resolve(SCRIPTS, script)], {
    input: stdin,
    encoding: 'utf8',
    env: { ...ISOLATED_ENV, CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT, ...env },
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
 * Runs git in a folder with a fixed identity.
 * @param {string} cwd The folder.
 * @param {string[]} args The git arguments.
 * @returns {string} The stdout.
 */
export const git = (cwd, args) => execFileSync(
  'git',
  ['-c', 'user.name=Test', '-c', `user.email=${TEST_EMAIL}`, ...args],
  { cwd, encoding: 'utf8', env: ISOLATED_ENV },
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
 * Creates a temporary git repo with one commit.
 * @param {object} [options] What to put in it.
 * @param {boolean} [options.hasProject] Create `.project/` (default true).
 * @param {string | null} [options.email] The local `user.email` (default a test one, null for none).
 * @param {object} [options.config] Content of `.project/config.json`.
 * @returns {string} The repo root.
 */
export const makeRepo = ({ hasProject = true, email = TEST_EMAIL, config = null } = {}) =>
{
  const root = makeFolder();
  git(root, ['init', '--quiet', '--initial-branch=main']);
  if (email) git(root, ['config', 'user.email', email]);
  if (hasProject) writeFile(join(root, '.project', 'brief.md'), '# Brief\n');
  if (config) writeFile(join(root, '.project', 'config.json'), JSON.stringify(config));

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
