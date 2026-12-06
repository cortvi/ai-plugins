import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { findProject, normalizePath } from '../../plugin/scripts/shared/project.mjs';
import { makeRepo } from '../helpers.mjs';


describe('findProject', () =>
{
  it('gives null when there is no .project/', () =>
  {
    assert.equal(findProject(makeRepo({ hasProject: false })), null);
  });

  it('gives the root of the project from one of its subfolders', () =>
  {
    const root = makeRepo();
    const folder = join(root, 'apps', 'web');
    mkdirSync(folder, { recursive: true });

    assert.equal(findProject(folder), normalizePath(root));
  });
});
