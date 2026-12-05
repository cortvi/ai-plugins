import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readJson } from './fixtures.mjs';


describe('plugin files the init-harness config.json', () =>
{
  it('protects production and main, the default of cms-guard', () =>
  {
    assert.deepEqual(readJson('skills', 'init-harness', 'files', '.project', 'config.json').protectedDatasets, ['production', 'main']);
  });
});
