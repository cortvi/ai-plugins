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

  it('has the keys init-harness asks for, empty, and the two kickoff fills with defaults', () =>
  {
    assert.deepEqual(Object.keys(config).sort(), ['leadDeveloper', 'protectedDatasets', 'resolutions', 'roles', 'techLead']);
    assert.equal(config.techLead, '');
    assert.equal(config.leadDeveloper, '');
    assert.deepEqual(config.roles, []);
    assert.ok(config.resolutions.length > 0);
  });
});
