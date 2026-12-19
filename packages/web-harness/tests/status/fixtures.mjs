import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { entryText, git, makeRepo as makeProject, runScriptRaw, writeFile } from '../helpers.mjs';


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
export const NO_FIT = '- ⚠️ No harness fit yet: `/kickoff` writes it once the brief is approved.';
export const NO_TECH_LEAD = '- ⚠️ [`.project/config.json`](config.json) names no `techLead`: change work waits until the developer names one.';
// The scripts the config expects, as `/kickoff` lists them for the Machine gate:
export const EXPECTED_SCRIPTS = ['lint', 'lint:fix', 'typecheck', 'test', 'test:e2e'];
// A package.json that has them all:
export const FULL_PACKAGE = JSON.stringify({ scripts: Object.fromEntries(EXPECTED_SCRIPTS.map((name) => [name, 'true'])) });


// Helpers:

// A repo with an empty `.project/` and no commit, and a `config.json` with this object when there is one:
export const makeRepo = ({ config = null } = {}) => makeProject({
  email: null,
  config,
  initialCommit: false,
});

export const write = (root, path, content) => writeFile(join(root, path), content);

// Writes a file of a repo, or removes it when there is no content, for a test that rewrites a repo between runs:
export const put = (root, path, content) => (content === null ? rmSync(join(root, path), { force: true }) : write(root, path, content));

// Empties `.project/` of a repo, for a test that builds another project in it each run:
export const resetProject = (root) =>
{
  rmSync(join(root, '.project'), { recursive: true, force: true });
  mkdirSync(join(root, '.project'));
};

// The sha of the commit a repo is on, read from its files as a git call costs more: its branch is a loose ref, as a repo of tests has no packed ones:
const headOf = (root) =>
{
  const head = readFileSync(join(root, '.git', 'HEAD'), 'utf8').trim();

  return head.startsWith('ref: ') ? readFileSync(join(root, '.git', head.slice(5)), 'utf8').trim() : head;
};

// Each paragraph is a -m: the last one is the trailer block when it is `Key: value` lines:
export const commit = (root, paragraphs, author = 'dev@example.com', name = 'Dev') =>
{
  git(root, ['add', '-A']);
  git(root, ['-c', `user.email=${author}`, '-c', `user.name=${name}`, 'commit', '-q', '--allow-empty', ...paragraphs.flatMap((text) => ['-m', text])]);

  return headOf(root);
};

export const runStatus = (cwd) => runScriptRaw('status/index.mjs', '', {}, cwd);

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

// A file as a test gives it: no file (null) and text stay as they are, flat frontmatter fields become a file with this body:
const fileText = (fields, body) => (fields === null || typeof fields === 'string' ? fields : entryText(fields, body));

// The bullets of the Kickoff section of a repo, the brief's then the harness fit's, once its brief.md and harness-fit.md have these
// frontmatter fields and its config.json this object (each null for no file, a string for the text of the file):
export const kickoffOf = (root, { brief = null, fit = null, config = null } = {}) =>
{
  put(root, '.project/brief.md', fileText(brief, '# Brief'));
  put(root, '.project/harness-fit.md', fileText(fit, '# Harness fit'));
  put(root, '.project/config.json', config === null || typeof config === 'string' ? config : JSON.stringify(config));

  return sectionOf(generate(root), KICKOFF).split('\n');
};
