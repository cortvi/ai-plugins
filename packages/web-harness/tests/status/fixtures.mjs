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
export const KICKOFF = '🧭 Kickoff';
export const WAITING ='⏳ Waiting on humans';
export const ASSUMPTIONS = '🤔 Open assumptions';
export const DECISIONS = '📌 Decisions';
export const OUT_OF_HARNESS = '🔀 Out-of-harness changes';
export const CHECKS = '🩺 Checks';
export const PACKAGE_LINK = '[`package.json`](../package.json)';
export const FULL_PACKAGE = JSON.stringify({
  scripts: {
    'lint': 'eslint .',
    'lint:fix': 'eslint . --fix',
    'typecheck': 'tsc --noEmit',
    'test': 'vitest run',
    'test:e2e': 'playwright test',
  },
});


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

export const git = (root, ...args) => execFileSync('git', args, {
  cwd: root,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
});

export const makeRepo = () =>
{
  const root = makeTempDir();
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'config', 'user.email', 'dev@example.com');
  git(root, 'config', 'user.name', 'Dev');
  git(root, 'config', 'commit.gpgsign', 'false');
  git(root, 'config', 'core.autocrlf', 'false');
  mkdirSync(join(root, '.project'));
  return root;
};

export const write = (root, path, content) =>
{
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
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

// The scripts a stack plan expects, as `/kickoff` lists them for the Machine gate:
export const EXPECTED_SCRIPTS = ['lint', 'lint:fix', 'typecheck', 'test', 'test:e2e'];

// Writes a stack plan the lead developer approved, expecting these scripts:
export const writeApprovedStack = (root, scripts = EXPECTED_SCRIPTS) => write(root, '.project/stack.md', entryText(APPROVED, stackBody(scripts)));

// The bullets of the Kickoff section of a repo: the brief's, then the stack plan's:
export const kickoffLines = (root) => sectionOf(generate(root), KICKOFF).split('\n');
