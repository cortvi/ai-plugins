import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decisionOf, makeRepo, reasonOf } from '../helpers.mjs';
import { AWAITING, BRIEF, STACK, check, setProject } from './fixtures.mjs';


describe('kickoff-gate asks until approved', () =>
{
  // The project is rewritten for each case, as a new repo costs more than the check:
  const root = makeRepo();

  const checkWith = (files) =>
  {
    setProject(root, files);
    const result = check(root, `${root}/src/app.js`);

    assert.equal(result.status, 0);

    return result;
  };

  // Each way a file fails to count: its text (null for no file):
  for (const [label, text] of [['missing', null], ['awaiting its approval', AWAITING]])
  {
    it(`asks when the brief is ${label}, and names that file only`, () =>
    {
      const result = checkWith({ brief: text });
      const reason = reasonOf(result);

      assert.equal(decisionOf(result), 'ask');
      assert.ok(reason.includes(BRIEF), reason);
      assert.ok(!reason.includes(STACK), reason);
    });
  }

  it('names both files when neither is approved', () =>
  {
    const result = checkWith({
      brief: null,
      stack: AWAITING,
    });
    const reason = reasonOf(result);

    assert.equal(decisionOf(result), 'ask');
    assert.ok(reason.includes(BRIEF), reason);
    assert.ok(reason.includes(STACK), reason);
  });

  it('passes once both are approved', () =>
  {
    const result = checkWith();

    assert.equal(decisionOf(result), null, reasonOf(result));
  });
});
