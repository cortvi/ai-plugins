import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { git, makeFolder, makeRepo } from '../helpers.mjs';
import { runCoverage } from './fixtures.mjs';


describe('running outside a project', () =>
{
  it('fails outside a git repository', () =>
  {
    const result = runCoverage(makeFolder());

    assert.equal(result.status, 1);
    assert.match(result.stderr, /not inside a git repository/);
  });

  it('fails in a git repository without .project/', () =>
  {
    const result = runCoverage(makeRepo({ hasProject: false }));

    assert.equal(result.status, 1);
    assert.match(result.stderr, /no \.project\/ folder/);
  });

  it('fails from a folder below the git root', () =>
  {
    const root = makeRepo();
    mkdirSync(join(root, 'apps'));
    const result = runCoverage(join(root, 'apps'));

    assert.equal(result.status, 1);
    assert.match(result.stderr, /not at the git root/);
  });
});
