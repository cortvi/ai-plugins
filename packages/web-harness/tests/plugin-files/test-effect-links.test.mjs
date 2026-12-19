import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { listFiles, skillLinks } from './fixtures.mjs';


describe('plugin files the test-effect skill links', () =>
{
  const TEST_EFFECT_DIR = join(PLUGIN_ROOT, 'skills', 'test-effect');
  const RUNTIME_DIR = join(TEST_EFFECT_DIR, 'files', 'test-effect');
  const RUNTIME_FILES = [
    'package.json', 'index.ts', 'types.ts', 'storage.ts', 'library.ts', 'transfer.ts',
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

  it('links the runtime folder and its API', () =>
  {
    const links = linksOf('SKILL.md');

    for (const link of ['files/test-effect/', 'files/test-effect/index.ts']) assert.ok(links.includes(link), `SKILL.md does not link ${link}`);
  });

  it('has the runtime files the skill relies on', () =>
  {
    for (const name of RUNTIME_FILES) assert.ok(existsSync(join(RUNTIME_DIR, name)), `files/test-effect/${name} does not exist`);
  });

  it('is the workspace package apps depend on, with Tweakpane and its types as dependencies', () =>
  {
    const manifest = JSON.parse(readFileSync(join(RUNTIME_DIR, 'package.json'), 'utf8'));

    assert.equal(manifest.name, '@web-harness/test-effect');
    assert.equal(manifest.exports['.'], './index.ts');
    for (const name of ['tweakpane', '@tweakpane/core']) assert.ok(manifest.dependencies?.[name], `package.json does not depend on ${name}`);
  });

  it('leaves no temporary marker on the runtime, which stays as harness code', () =>
  {
    for (const name of readdirSync(RUNTIME_DIR).filter((file) => file.endsWith('.ts')))
    {
      assert.ok(!readFileSync(join(RUNTIME_DIR, name), 'utf8').includes('TEMPORARY'), `files/test-effect/${name} is marked TEMPORARY`);
    }
  });
});
