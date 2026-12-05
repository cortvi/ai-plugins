import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { tableTargets } from './fixtures.mjs';


const INIT_FILES = join(PLUGIN_ROOT, 'skills', 'init-harness', 'files');
// Rows of the init skill's file table that merge into a project file instead of copying one from `files/`:
const MERGE_ONLY_TARGETS = new Set(['.gitignore', 'package.json']);
// What `/kickoff` writes, so it lives in its own `files/`:
const KICKOFF_FILES = ['eslint', 'stylelint', '.github'];


describe('plugin files the init-harness file table', () =>
{
  const targets = tableTargets('skills', 'init-harness', 'SKILL.md').filter((target) => !MERGE_ONLY_TARGETS.has(target));

  it('names the files it copies', () =>
  {
    assert.ok(targets.includes('.claude/settings.json'), targets.join(', '));
    assert.ok(targets.length >= 8, targets.join(', '));
  });

  it('has every file it copies under files/', () =>
  {
    for (const target of targets) assert.ok(existsSync(join(INIT_FILES, target)), `files/${target} does not exist`);
  });

  it('leaves the stack-dependent files to kickoff', () =>
  {
    for (const folder of KICKOFF_FILES) assert.equal(existsSync(join(INIT_FILES, folder)), false, `files/${folder} should be under skills/kickoff/files/`);
    for (const target of targets) assert.equal(KICKOFF_FILES.some((folder) => target.startsWith(folder)), false, target);
  });
});
