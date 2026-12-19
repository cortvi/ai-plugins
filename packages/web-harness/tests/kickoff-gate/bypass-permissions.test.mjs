import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decisionOf, makeRepo, reasonOf } from '../helpers.mjs';
import { AWAITING, BRIEF, checkEntry, setProject } from './fixtures.mjs';


describe('kickoff-gate bypassPermissions', () =>
{
  const root = makeRepo();
  setProject(root, { brief: AWAITING });

  it('denies what it asks about otherwise', () =>
  {
    const result = checkEntry(root, `${root}/src/app.js`, { mode: 'bypassPermissions' });

    assert.equal(result.status, 0);
    assert.equal(decisionOf(result), 'deny');
    assert.ok(reasonOf(result).includes(BRIEF), reasonOf(result));
  });
});
