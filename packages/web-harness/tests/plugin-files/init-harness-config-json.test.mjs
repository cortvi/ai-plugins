import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readJson } from './fixtures.mjs';


describe('plugin files the init-harness config.json', () =>
{
  const config = readJson('skills', 'init-harness', 'files', '.project', 'config.json');

  it('names no tech lead and no lead developer until /init-harness asks: two empty lists', () =>
  {
    assert.deepEqual(config.techLead, []);
    assert.deepEqual(config.leadDeveloper, []);
  });

  it('protects production and main, the default of cms-guard', () =>
  {
    assert.deepEqual(config.protectedDatasets, ['production', 'main']);
  });

  it('expects no scripts until the approved harness fit writes them', () =>
  {
    assert.deepEqual(config.expectedScripts, []);
  });

  it('addresses the designer and the client by default, without identifiers', () =>
  {
    assert.deepEqual(config.roles, [{ roleType: 'designer' }, { roleType: 'client' }]);
  });
});
