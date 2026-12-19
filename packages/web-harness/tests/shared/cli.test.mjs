import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { git, makeFolder, makeRepo, runScriptRaw } from '../helpers.mjs';


// The scripts that generate a file of `.project/`, which run only from the root of a project:
const SCRIPTS = ['status', 'coverage'];

describe('requireProjectRoot', () =>
{
  for (const name of SCRIPTS)
  {
    describe(`in the ${name} script`, () =>
    {
      const run = (cwd) => runScriptRaw(`${name}/index.mjs`, '', {}, cwd);

      it('fails outside a git repository', () =>
      {
        const result = run(makeFolder());

        assert.equal(result.status, 1);
        assert.match(result.stderr, /not inside a git repository/);
      });

      it('fails in a git repository without .project/', () =>
      {
        const root = makeFolder();
        git(root, ['init', '--quiet']);
        const result = run(root);

        assert.equal(result.status, 1);
        assert.match(result.stderr, /no \.project\/ folder/);
      });

      it('fails from a folder below the git root', () =>
      {
        const root = makeRepo({ initialCommit: false });
        mkdirSync(join(root, 'apps'));
        const result = run(join(root, 'apps'));

        assert.equal(result.status, 1);
        assert.match(result.stderr, /not at the git root/);
      });
    });
  }
});
