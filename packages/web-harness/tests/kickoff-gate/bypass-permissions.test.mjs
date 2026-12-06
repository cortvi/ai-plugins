import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AWAITING, check, decisionOf, makeProject, reasonOf } from './fixtures.mjs';


describe('kickoff-gate bypassPermissions', () =>
{
  const root = makeProject({ brief: AWAITING });
  const path = `${root}/src/app.js`;

  it('denies what it asks about otherwise, with a reason written for Claude', () =>
  {
    const result = check(root, path, { mode: 'bypassPermissions' });

    assert.equal(result.status, 0);
    assert.equal(decisionOf(result), 'deny');
    assert.match(reasonOf(result), /\.project\/brief\.md/);
    assert.match(reasonOf(result), /skips permission prompts.*the developer/);
    assert.doesNotMatch(reasonOf(result), /Approve only/);
  });

  it('still asks in the other modes and when the mode is missing', () =>
  {
    for (const mode of ['default', 'plan', 'acceptEdits', 'auto', 'dontAsk', undefined])
    {
      assert.equal(decisionOf(check(root, path, { mode })), 'ask', String(mode));
    }
  });
});
