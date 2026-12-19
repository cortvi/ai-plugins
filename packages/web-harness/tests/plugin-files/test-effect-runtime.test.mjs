import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { skillLinks } from './fixtures.mjs';


describe('the test-effect runtime package', () =>
{
  const RUNTIME_DIR = join(PLUGIN_ROOT, 'skills', 'test-effect', 'files', 'test-effect');
  const sources = readdirSync(RUNTIME_DIR).filter((file) => file.endsWith('.ts'));

  it('is linked from SKILL.md, with its API', () =>
  {
    const links = skillLinks('test-effect', 'SKILL.md');

    for (const link of ['files/test-effect/', 'files/test-effect/index.ts']) assert.ok(links.includes(link), `SKILL.md does not link ${link}`);
  });

  it('is the workspace package apps depend on, with Tweakpane and its types as dependencies', () =>
  {
    const manifest = JSON.parse(readFileSync(join(RUNTIME_DIR, 'package.json'), 'utf8'));

    assert.equal(manifest.name, '@web-harness/test-effect');
    assert.equal(manifest.exports['.'], './index.ts');
    for (const name of ['tweakpane', '@tweakpane/core']) assert.ok(manifest.dependencies?.[name], `package.json does not depend on ${name}`);
  });

  it('imports only modules that exist', () =>
  {
    assert.ok(sources.includes('index.ts'));
    for (const name of sources)
    {
      for (const [, path] of readFileSync(join(RUNTIME_DIR, name), 'utf8').matchAll(/from '(\.[^']*)'/g)) assert.ok(existsSync(join(RUNTIME_DIR, `${path}.ts`)), `${name} imports ${path}, which does not exist`);
    }
  });

  it('carries no marker comment, so it stays as harness code', () =>
  {
    for (const name of sources) assert.doesNotMatch(readFileSync(join(RUNTIME_DIR, name), 'utf8'), /\/\/\s*test-effect:/, `${name} has a test-effect marker comment`);
  });
});
