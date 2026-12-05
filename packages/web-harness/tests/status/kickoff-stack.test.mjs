import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { KICKOFF, generate, kickoffLines, makeRepo, sectionOf, write } from './fixtures.mjs';
import { APPROVED, entryText } from './records.mjs';


describe('Kickoff the stack plan', () =>
{
  const NO_STACK = '- ⚠️ No stack plan yet: `/kickoff` writes it once the brief is approved.';
  const AWAITING = "- ⚠️ [stack.md](stack.md) awaits the lead developer's approval.";
  const NO_DATE = '- ⚠️ [stack.md](stack.md) has no valid approval date.';
  const BRIEF_APPROVED = '- [brief.md](brief.md) approved by lead@example.com on 2026-11-20.';

  // The stack plan's bullet of the Kickoff section of a project whose stack.md has these frontmatter fields (none: no
  // stack.md) and whose config has this lead developer:
  const stackOf = (fields, leadDeveloper) =>
  {
    const root = makeRepo();
    if (fields) write(root, '.project/stack.md', entryText(fields, '# Stack'));
    if (leadDeveloper !== undefined) write(root, '.project/config.json', JSON.stringify({ leadDeveloper }));
    return kickoffLines(root)[1];
  };

  it('says the stack plan is not written yet when there is no stack.md', () =>
  {
    assert.equal(stackOf(null), NO_STACK);
  });

  it('awaits the approval when approved-by is empty or missing, or the file has no frontmatter', () =>
  {
    assert.equal(stackOf({ 'approved-by': '', 'approved': '2026-11-20' }), AWAITING);
    assert.equal(stackOf({}), AWAITING);

    const root = makeRepo();
    write(root, '.project/stack.md', '# Stack\n');
    assert.equal(kickoffLines(root)[1], AWAITING);
  });

  it('has no valid approval date when approved is empty, missing or not a date', () =>
  {
    assert.equal(stackOf({ 'approved-by': 'lead@example.com', 'approved': '' }), NO_DATE);
    assert.equal(stackOf({ 'approved-by': 'lead@example.com' }), NO_DATE);
    assert.equal(stackOf({ 'approved-by': 'lead@example.com', 'approved': '20/11/2026' }), NO_DATE);
  });

  it('names who approved and when', () =>
  {
    assert.equal(stackOf(APPROVED), '- [stack.md](stack.md) approved by lead@example.com on 2026-11-20.');
  });

  it('accepts the lead developer whatever the case of the email, and says so when someone else approved', () =>
  {
    assert.equal(stackOf({ ...APPROVED, 'approved-by': 'Lead@Example.com' }, 'lead@example.com'), '- [stack.md](stack.md) approved by Lead@Example.com on 2026-11-20.');
    assert.equal(stackOf({ ...APPROVED, 'approved-by': 'dev@example.com' }, 'lead@example.com'), '- ⚠️ [stack.md](stack.md) is approved by dev@example.com, not the lead developer (lead@example.com).');
  });

  it('keeps the two bullets apart: each shows its own file, brief first', () =>
  {
    const root = makeRepo();
    write(root, '.project/stack.md', entryText(APPROVED, '# Stack'));
    assert.deepEqual(sectionOf(generate(root), KICKOFF).split('\n'), [
      '- ⚠️ No brief yet: the developer runs `/kickoff`.',
      '- [stack.md](stack.md) approved by lead@example.com on 2026-11-20.',
    ]);

    write(root, '.project/brief.md', entryText(APPROVED, '# Brief'));
    write(root, '.project/stack.md', entryText({}, '# Stack'));
    assert.deepEqual(kickoffLines(root), [BRIEF_APPROVED, AWAITING]);
  });
});
