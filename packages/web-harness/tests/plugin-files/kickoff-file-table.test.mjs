import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { readText, tableTargets } from './fixtures.mjs';


const KICKOFF_FILES = join(PLUGIN_ROOT, 'skills', 'kickoff', 'files');
// Rows of the file table that merge into a project file instead of copying one from `files/`:
const MERGE_ONLY_TARGETS = new Set(['package.json']);
// The lint configs have their own sections, with a README each that says how to merge them:
const LINT_FILES = ['eslint/harness.mjs', 'eslint/README.md', 'stylelint/stylelint.config.mjs', 'stylelint/README.md'];


describe('plugin files the kickoff file table', () =>
{
  const targets = tableTargets('skills', 'kickoff', 'apply.md').filter((target) => !MERGE_ONLY_TARGETS.has(target));

  it('names the CI workflow it copies', () =>
  {
    assert.deepEqual(targets, ['.github/workflows/ci.yml']);
  });

  it('has every file it copies under files/', () =>
  {
    for (const target of targets) assert.ok(existsSync(join(KICKOFF_FILES, target)), `files/${target} does not exist`);
  });

  it('has the lint configs and their READMEs under files/', () =>
  {
    for (const file of LINT_FILES) assert.ok(existsSync(join(KICKOFF_FILES, file)), `files/${file} does not exist`);
  });

  it('names the ESLint and Stylelint READMEs as the way to merge them', () =>
  {
    const text = readText('skills', 'kickoff', 'apply.md');

    assert.match(text, /merge `files\/eslint\/` as its README says/);
    assert.match(text, /merge `files\/stylelint\/` as its README says/);
  });
});
