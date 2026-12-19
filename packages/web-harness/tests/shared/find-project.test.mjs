import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { findProject, normalizePath } from '../../plugin/scripts/shared/project.mjs';
import { makeFolder, makeRepo, writeFile } from '../helpers.mjs';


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

  it('finds a project through a .git file, as a worktree or a submodule has', () =>
  {
    const root = makeFolder();
    writeFile(join(root, '.git'), 'gitdir: ../elsewhere/.git/worktrees/web\n');
    mkdirSync(join(root, '.project'));
    const folder = join(root, 'apps', 'web');

    assert.equal(findProject(folder), normalizePath(root));
  });

  it('gives null for a nested repo whose root has no .project/, as for a folder outside any repo', () =>
  {
    const outer = makeRepo();
    const inner = join(outer, 'vendor', 'lib');
    mkdirSync(join(inner, '.git'), { recursive: true });

    assert.equal(findProject(join(inner, 'src')), null);
    assert.equal(findProject(makeFolder()), null);
  });

  it('gives null for a .project/ in a folder that is not in a git work tree', () =>
  {
    const folder = makeFolder();
    mkdirSync(join(folder, '.project'));

    assert.equal(findProject(folder), null);
  });
});
