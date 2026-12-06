import assert from 'node:assert/strict';
import { mkdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { decisionOf, makeFolder, makeRepo, reasonOf } from '../helpers.mjs';
import { AWAITING, check, setProject } from './fixtures.mjs';


describe('kickoff-gate where it runs', () =>
{
  // Nothing is approved in this project, so a pass is the gate not applying:
  const root = makeRepo();
  setProject(root, {
    brief: AWAITING,
    remodel: null,
  });
  const passes = (path, options) =>
  {
    const result = check(root, path, options);

    assert.equal(result.status, 0, path);
    assert.equal(decisionOf(result), null, `${path} -> ${reasonOf(result)}`);
  };

  it('does nothing without .project/', () =>
  {
    const bare = makeRepo({ hasProject: false });

    assert.equal(decisionOf(check(bare, join(bare, 'src', 'app.js'))), null);
  });

  it('does nothing for a path outside the project root', () =>
  {
    passes(join(makeFolder(), 'notes.md'));
    passes('../notes.md');
  });

  it('leaves the setup files open: anything under .project/ and .claude/, and the root CLAUDE.md, .gitignore and package.json', () =>
  {
    for (const path of ['.project/brief.md', '.project/decisions/20261120-x.md', '.claude/settings.json', 'CLAUDE.md', '.gitignore', 'package.json'])
    {
      passes(join(root, path));
    }
  });

  it('reads a path relative to the working directory, not to the root', () =>
  {
    const cwd = join(root, 'web');
    mkdirSync(cwd);

    passes('../.project/harness-remodel.md', { cwd });
    for (const path of ['package.json', 'CLAUDE.md', '../web/src/app.js'])
    {
      assert.equal(decisionOf(check(root, path, { cwd })), 'ask', path);
    }
  });

  it('gates by the project of the edited file, wherever the session runs, even in a folder that does not exist yet', () =>
  {
    for (const cwd of [makeFolder(), makeRepo({ hasProject: false })])
    {
      assert.equal(decisionOf(check(root, join(root, 'src', 'new', 'app.js'), { cwd })), 'ask', cwd);
    }
  });

  it('gates a path through a link to the project, as git gives the root as a real path', () =>
  {
    // A junction needs no admin rights on Windows; elsewhere the type is ignored and it is a folder symlink:
    const link = join(makeFolder(), 'link');
    symlinkSync(root, link, 'junction');

    assert.equal(decisionOf(check(root, join(link, 'src', 'app.js'), { cwd: link })), 'ask');
  });

  it('gates NotebookEdit by its notebook path', () =>
  {
    assert.equal(decisionOf(check(root, join(root, 'analysis.ipynb'), { tool: 'NotebookEdit' })), 'ask');
    passes(join(root, '.project', 'notes.ipynb'), { tool: 'NotebookEdit' });
  });
});
