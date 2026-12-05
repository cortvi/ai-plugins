import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { readText } from './fixtures.mjs';


const INIT_FILES = join(PLUGIN_ROOT, 'skills', 'init-harness', 'files');
// Rows of the init skill's file table that merge into a project file instead of copying one from `files/`:
const MERGE_ONLY_TARGETS = new Set(['.gitignore', 'package.json']);


describe('plugin files the init-harness file table', () =>
{
  // The first column of each row, as the paths it names in backticks:
  const targets = readText('skills', 'init-harness', 'SKILL.md')
    .split('\n')
    .filter((line) => line.startsWith('| `'))
    .flatMap((line) => [...line.split('|')[1].matchAll(/`([^`]+)`/g)].map((match) => match[1]))
    .filter((target) => !MERGE_ONLY_TARGETS.has(target));

  it('names the files it copies', () =>
  {
    assert.ok(targets.includes('.claude/settings.json'), targets.join(', '));
    assert.ok(targets.length >= 8, targets.join(', '));
  });

  it('has every file it copies under files/', () =>
  {
    for (const target of targets) assert.ok(existsSync(join(INIT_FILES, target)), `files/${target} does not exist`);
  });
});
