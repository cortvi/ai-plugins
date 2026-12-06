import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { APPROVED, entryText, stackBody } from './records.mjs';


const SCRIPT_PATH = fileURLToPath(new URL('../../plugin/scripts/status/index.mjs', import.meta.url));
const TEMP_DIRS = [];
// Set on every git call, so a repo needs no config of its own (its commits need an identity, and the machine's settings must not leak in):
const GIT_SETTINGS = ['user.email=dev@example.com', 'user.name=Dev', 'commit.gpgsign=false', 'core.autocrlf=false'].flatMap((setting) => ['-c', setting]);
export const KICKOFF = '🧭 Kickoff';
export const WAITING = '⏳ Waiting on humans';
export const ASSUMPTIONS = '🤔 Open assumptions';
export const DECISIONS = '📌 Decisions';
export const OUT_OF_HARNESS = '🔀 Out-of-harness changes';
export const CHECKS = '🩺 Checks';
export const PACKAGE_LINK = '[`package.json`](../package.json)';
export const ALL_PASS = '✅ All checks pass.';
export const NO_PACKAGE = '- ⚠️ No package.json at the project root.';
export const NO_BRIEF = '- ⚠️ No brief yet: the developer runs `/kickoff`.';
export const NO_STACK = '- ⚠️ No stack plan yet: `/kickoff` writes it once the brief is approved.';
// The scripts a stack plan expects, as `/kickoff` lists them for the Machine gate:
export const EXPECTED_SCRIPTS = ['lint', 'lint:fix', 'typecheck', 'test', 'test:e2e'];
// A package.json that has them all:
export const FULL_PACKAGE = JSON.stringify({ scripts: Object.fromEntries(EXPECTED_SCRIPTS.map((name) => [name, 'true'])) });


after(() =>
{
  for (const dir of TEMP_DIRS) rmSync(dir, { recursive: true, force: true });
});


// Helpers:

export const makeTempDir = () =>
{
  const dir = mkdtempSync(join(tmpdir(), 'status-test-'));
  TEMP_DIRS.push(dir);
  return dir;
};

export const git = (root, ...args) => execFileSync('git', [...GIT_SETTINGS, ...args], {
  cwd: root,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
});

export const makeRepo = () =>
{
  const root = makeTempDir();
  git(root, 'init', '-q', '-b', 'main');
  mkdirSync(join(root, '.project'));
  return root;
};

export const write = (root, path, content) =>
{
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
};

// Writes a file of a repo, or removes it when there is no content, for a test that rewrites a repo between runs:
export const put = (root, path, content) => (content === null ? rmSync(join(root, path), { force: true }) : write(root, path, content));

// Empties `.project/` of a repo, for a test that builds another project in it each run:
export const resetProject = (root) =>
{
  rmSync(join(root, '.project'), { recursive: true, force: true });
  mkdirSync(join(root, '.project'));
};

// Each paragraph is a -m: the last one is the trailer block when it is `Key: value` lines:
export const commit = (root, paragraphs, author = 'dev@example.com', name = 'Dev') =>
{
  git(root, 'add', '-A');
  git(root, '-c', `user.email=${author}`, '-c', `user.name=${name}`, 'commit', '-q', '--allow-empty', ...paragraphs.flatMap((text) => ['-m', text]));
  return git(root, 'rev-parse', 'HEAD').trim();
};

export const runStatus = (cwd) => spawnSync(process.execPath, [SCRIPT_PATH], {
  cwd,
  encoding: 'utf8',
});

export const generate = (root) =>
{
  const result = runStatus(root);
  assert.equal(result.status, 0, result.stderr);
  return readFileSync(join(root, '.project/status.md'), 'utf8');
};

// The text of one `## ` section, without its heading:
export const sectionOf = (status, title) =>
{
  const start = status.indexOf(`## ${title}\n`);
  assert.notEqual(start, -1, `no "${title}" section`);
  const rest = status.slice(start + `## ${title}\n`.length);
  const end = rest.search(/^## /m);
  return (end === -1 ? rest : rest.slice(0, end)).trim();
};

// The config that names the lead developer who approved the files of `APPROVED`; an approval doesn't count without one:
export const LEAD_CONFIG = { leadDeveloper: APPROVED['approved-by'] };

// Writes a stack plan the lead developer approved, expecting these scripts, and the config that names the lead developer:
export const writeApprovedStack = (root, scripts = EXPECTED_SCRIPTS) =>
{
  write(root, '.project/config.json', JSON.stringify(LEAD_CONFIG));
  write(root, '.project/stack.md', entryText(APPROVED, stackBody(scripts)));
};

// A file as a test gives it: no file (null) and text stay as they are, flat frontmatter fields become a file with this body:
const fileText = (fields, body) => (fields === null || typeof fields === 'string' ? fields : entryText(fields, body));

// The bullets of the Kickoff section of a repo, the brief's then the stack plan's, once its brief.md and stack.md have these
// frontmatter fields and its config.json this object (each null for no file, a string for the text of the file):
export const kickoffOf = (root, { brief = null, stack = null, config = null } = {}) =>
{
  put(root, '.project/brief.md', fileText(brief, '# Brief'));
  put(root, '.project/stack.md', fileText(stack, '# Stack'));
  put(root, '.project/config.json', config === null || typeof config === 'string' ? config : JSON.stringify(config));

  return sectionOf(generate(root), KICKOFF).split('\n');
};
