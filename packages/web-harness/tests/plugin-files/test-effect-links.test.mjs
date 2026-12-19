import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { listFiles, skillLinks } from './fixtures.mjs';


describe('plugin files the test-effect skill links', () =>
{
  const TEST_EFFECT_DIR = join(PLUGIN_ROOT, 'skills', 'test-effect');
  const RUNTIME_DIR = join(TEST_EFFECT_DIR, 'files', 'test-effect');
  const RUNTIME_FILES = [
    'enabled.ts', 'index.ts', 'types.ts', 'storage.ts', 'library.ts', 'transfer.ts',
    'shell.ts', 'registry.ts', 'visibility.ts', 'preset-ui.ts', 'compare-ui.ts', 'playback-ui.ts',
  ];
  const markdownFiles = listFiles('skills/test-effect').filter((name) => name.endsWith('.md'));
  const linksOf = (name) => skillLinks('test-effect', name);

  it('has the skill file', () =>
  {
    assert.deepEqual(markdownFiles, ['SKILL.md']);
  });

  it('points every link at a file or folder that exists', () =>
  {
    for (const name of markdownFiles)
    {
      for (const link of linksOf(name)) assert.ok(existsSync(join(TEST_EFFECT_DIR, link)), `${name} links ${link}, which does not exist`);
    }
  });

  it('links the runtime folder and the files it tells Conductor to edit', () =>
  {
    const links = linksOf('SKILL.md');

    for (const link of ['files/test-effect/', 'files/test-effect/enabled.ts', 'files/test-effect/index.ts']) assert.ok(links.includes(link), `SKILL.md does not link ${link}`);
  });

  it('has the runtime files the skill relies on', () =>
  {
    for (const name of RUNTIME_FILES) assert.ok(existsSync(join(RUNTIME_DIR, name)), `files/test-effect/${name} does not exist`);
  });
});
