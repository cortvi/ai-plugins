import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readJson } from './fixtures.mjs';


describe('plugin files the init-harness config.json', () =>
{
  const config = readJson('skills', 'init-harness', 'files', '.project', 'config.json');

  it('protects production and main, the default of cms-guard', () =>
  {
    assert.deepEqual(config.protectedDatasets, ['production', 'main']);
  });

  it('expects no scripts until the approved harness remodel writes them', () =>
  {
    assert.deepEqual(config.expectedScripts, []);
  });
});
