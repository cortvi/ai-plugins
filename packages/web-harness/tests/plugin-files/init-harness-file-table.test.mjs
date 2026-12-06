import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { assertFilesExist, readText, tableTargets } from './fixtures.mjs';


const INIT_FILES = join(PLUGIN_ROOT, 'skills', 'init-harness', 'files');
// Rows of the init skill's file table that merge into a project file instead of copying one from `files/`:
const MERGE_ONLY_TARGETS = new Set(['.gitignore', 'package.json']);


describe('plugin files the init-harness file table', () =>
{
  it('has every file it copies under files/', () =>
  {
    const targets = tableTargets('skills', 'init-harness', 'SKILL.md').filter((target) => !MERGE_ONLY_TARGETS.has(target));

    assertFilesExist(INIT_FILES, targets);
  });

  it('runs the scripts from the plugin: each one it names is under plugin/scripts/', () =>
  {
    const scripts = [...readText('skills', 'init-harness', 'SKILL.md').matchAll(/\.claude\/skills\/web-harness\/scripts\/([\w-]+)\/index\.mjs/g)].map((match) => match[1]);

    assert.ok(scripts.length > 0, 'init-harness/SKILL.md names no script');
    for (const script of new Set(scripts)) assert.ok(existsSync(join(PLUGIN_ROOT, 'scripts', script, 'index.mjs')), `scripts/${script}/index.mjs does not exist`);
  });
});
