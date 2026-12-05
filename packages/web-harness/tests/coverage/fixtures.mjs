import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeRepo, writeFile } from '../helpers.mjs';


const SCRIPT_PATH = fileURLToPath(new URL('../../plugin/skills/init-harness/files/.project/scripts/coverage/index.mjs', import.meta.url));
export const MISSING_COMMENT = 'No `/** */` comment at the top of the file';
const FILE_HEADING = /^### 🧪 \[(.+?)\]\(\.\.\//gm;

export const runCoverage = (cwd) => spawnSync(process.execPath, [SCRIPT_PATH], {
  cwd,
  encoding: 'utf8',
});

export const generate = (root) =>
{
  const result = runCoverage(root);
  assert.equal(result.status, 0, result.stderr);

  return readFileSync(join(root, '.project', 'coverage.md'), 'utf8');
};

// Generates the file for a repo holding one test file, and gives the part below the folder heading:
export const coverageOf = (source, path = 'tests/a.test.ts') =>
{
  const root = makeRepo();
  writeFile(join(root, path), source);

  return generate(root);
};

// The names of the test files in the folder sections, in order (the Gaps section above them links the full paths):
export const fileNames = (text) => [...text.slice(text.indexOf('## 📁')).matchAll(FILE_HEADING)].map((match) => match[1]);

// The list of titles of the single test file of a repo, one line per entry:
export const listOf = (source, path) =>
{
  const text = coverageOf(source, path);
  const lines = text.split('\n');
  const folder = lines.findIndex((line) => line.startsWith('## 📁'));
  const start = lines.findIndex((line, index) => index > folder && line.startsWith('- '));
  const end = lines.indexOf('', start);

  return lines.slice(start, end === -1 ? undefined : end);
};
