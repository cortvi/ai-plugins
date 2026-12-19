import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decisionOf, makeRepo, reasonOf } from '../helpers.mjs';
import { AWAITING, BRIEF, checkEntry, setProject } from './fixtures.mjs';


describe('kickoff-gate hook entry', () =>
{
  const root = makeRepo();

  it('prints an ask decision as PreToolUse JSON and exits 0', () =>
  {
    setProject(root, { brief: AWAITING });
    const result = checkEntry(root, `${root}/src/app.js`);

    assert.equal(result.status, 0);
    assert.equal(result.output.hookSpecificOutput.hookEventName, 'PreToolUse');
    assert.equal(decisionOf(result), 'ask');
    assert.ok(reasonOf(result).includes(BRIEF), reasonOf(result));
    assert.ok(reasonOf(result).endsWith('Approve only if the lead developer authorized this edit.'), reasonOf(result));
  });

  it('prints nothing for an edit it allows', () =>
  {
    setProject(root);
    const result = checkEntry(root, `${root}/src/app.js`);

    assert.equal(result.status, 0);
    assert.equal(result.output, null);
  });
});
