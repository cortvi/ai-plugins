import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { makeRepo, writeFile } from '../helpers.mjs';
import { assertAllowed, assertAsks, check, root } from './fixtures.mjs';


describe('cms-guard protectedDatasets in .project/config.json', () =>
{
  it('uses the listed names instead of the default', () =>
  {
    const custom = makeRepo({ config: { protectedDatasets: ['Production', 'staging', 'main'] } });

    assertAsks(custom, [
      'sanity datasets delete staging',
      'sanity datasets delete production',
      'datocms migrations:run --in-place --source main',
    ]);
    assertAllowed(custom, [
      'sanity datasets delete dev',
      'datocms migrations:run --in-place --source sandbox-1',
    ]);
  });

  it('falls back to production and main when the file or the key is missing', () =>
  {
    const withoutKey = makeRepo({ config: { techLead: ['lead@example.com'] } });

    assertAsks(root, ['sanity datasets delete production', 'datocms environments:destroy main']);
    assertAsks(withoutKey, ['sanity datasets delete production', 'datocms environments:destroy main']);
    assertAllowed(withoutKey, ['sanity datasets delete staging', 'datocms environments:destroy sandbox-1']);
  });

  it('protects main, Dato\'s primary environment, by default, and only while the list names it', () =>
  {
    assertAsks(root, ['datocms environments:fork sandbox-1 main', 'sanity datasets delete main'], /protected "main"/);
    assertAllowed(makeRepo({ config: { protectedDatasets: ['production'] } }), ['datocms environments:destroy main']);
  });

  it('reads a config that starts with a byte order mark, as PowerShell 5.1 writes it', () =>
  {
    const custom = makeRepo();
    writeFile(join(custom, '.project', 'config.json'), `﻿${JSON.stringify({ protectedDatasets: ['staging'] })}`);

    assertAsks(custom, ['sanity datasets delete staging']);
    assertAllowed(custom, ['sanity datasets delete production']);
  });

  it('exits 2 when the file is not valid', () =>
  {
    const broken = makeRepo();
    writeFile(join(broken, '.project', 'config.json'), '{ not json');
    const wrongShape = makeRepo({ config: { protectedDatasets: 'production' } });

    assert.equal(check(broken, 'sanity datasets delete staging').status, 2);
    assert.equal(check(wrongShape, 'sanity datasets delete staging').status, 2);
  });
});
