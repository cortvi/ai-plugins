import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AWAITING, approvedBy, check, decisionOf, makeProject, reasonOf } from './fixtures.mjs';


describe('kickoff-gate asks until approved', () =>
{
  const FILES = [
    ['brief', '.project/brief.md'],
    ['stack', '.project/stack.md'],
  ];
  // Each way a file fails to count: its text (null for no file) and what the reason says of it:
  const PROBLEMS = [
    ['missing', null, 'is missing'],
    ['awaiting', AWAITING, 'is not approved yet'],
    ['without a date', approvedBy('lead@example.com', ''), 'has no valid approval date'],
    ['approved by someone else', approvedBy('dev@example.com'), 'is approved by someone other than the lead developer'],
  ];

  const askAbout = (project) =>
  {
    const root = makeProject(project);
    const result = check(root, `${root}/src/app.js`);

    assert.equal(result.status, 0);
    assert.equal(decisionOf(result), 'ask');

    return reasonOf(result);
  };

  for (const [name, path] of FILES)
  {
    for (const [label, text, says] of PROBLEMS)
    {
      it(`asks when the ${name} is ${label}, and names that file only`, () =>
      {
        const reason = askAbout({ [name]: text });
        const [other] = FILES.map(([, otherPath]) => otherPath).filter((otherPath) => otherPath !== path);

        assert.ok(reason.includes(`${path} ${says}`), reason);
        assert.ok(!reason.includes(other), reason);
      });
    }
  }

  it('asks when both files are approved but the config names no lead developer, and names both', () =>
  {
    const reason = askAbout({ lead: '' });

    for (const [, path] of FILES) assert.ok(reason.includes(`${path} is approved, but .project/config.json names no lead developer`), reason);
  });

  it('names both files when neither is approved, and says who decides', () =>
  {
    const reason = askAbout({
      brief: null,
      stack: AWAITING,
    });

    assert.ok(reason.includes('.project/brief.md is missing'), reason);
    assert.ok(reason.includes('.project/stack.md is not approved yet'), reason);
    assert.match(reason, /lead developer authorized this edit/);
  });

  it('passes once both are approved, the lead developer\'s email in any case', () =>
  {
    const root = makeProject({ brief: approvedBy('Lead@Example.com') });
    const result = check(root, `${root}/src/app.js`);

    assert.equal(result.status, 0);
    assert.equal(decisionOf(result), null, reasonOf(result));
  });
});
