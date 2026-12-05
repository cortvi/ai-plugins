import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CHECKS, generate, kickoffLines, makeRepo, sectionOf, write } from './fixtures.mjs';
import { entryText } from './records.mjs';


describe('Kickoff the brief', () =>
{
  const NO_BRIEF = '- ⚠️ No brief yet: the developer runs `/kickoff`.';
  const AWAITING = "- ⚠️ [brief.md](brief.md) awaits the lead developer's approval.";
  const NO_DATE = '- ⚠️ [brief.md](brief.md) has no valid approval date.';

  // The brief's bullet of the Kickoff section of a project whose brief has these frontmatter fields (none: no brief.md) and whose config has these:
  const briefOf = (fields, config) =>
  {
    const root = makeRepo();
    if (fields) write(root, '.project/brief.md', entryText(fields, '# Brief'));
    if (config !== undefined) write(root, '.project/config.json', typeof config === 'string' ? config : JSON.stringify(config));
    return kickoffLines(root)[0];
  };

  it('asks for /kickoff when there is no brief', () =>
  {
    assert.equal(briefOf(null), NO_BRIEF);
  });

  it('awaits the approval when approved-by is empty or missing, whatever the date says', () =>
  {
    assert.equal(briefOf({ 'approved-by': '', 'approved': '' }), AWAITING);
    assert.equal(briefOf({ 'approved-by': '', 'approved': '2026-11-20' }), AWAITING);
    assert.equal(briefOf({ approved: '2026-11-20' }), AWAITING);
    assert.equal(briefOf({}), AWAITING);
  });

  it('awaits the approval when the brief has no frontmatter at all', () =>
  {
    const root = makeRepo();
    write(root, '.project/brief.md', '# Brief\n');
    assert.equal(kickoffLines(root)[0], AWAITING);
  });

  it('has no valid approval date when approved is empty, missing or not a date', () =>
  {
    assert.equal(briefOf({ 'approved-by': 'lead@example.com', 'approved': '' }), NO_DATE);
    assert.equal(briefOf({ 'approved-by': 'lead@example.com' }), NO_DATE);
    assert.equal(briefOf({ 'approved-by': 'lead@example.com', 'approved': '20/11/2026' }), NO_DATE);
    assert.equal(briefOf({ 'approved-by': 'lead@example.com', 'approved': '2026-11-20T10:00' }), NO_DATE);
  });

  it('names who approved and when', () =>
  {
    assert.equal(briefOf({ 'approved-by': 'lead@example.com', 'approved': '2026-11-20' }), '- [brief.md](brief.md) approved by lead@example.com on 2026-11-20.');
  });

  it('names who approved when the config has no lead developer, an empty one or none readable', () =>
  {
    const approved = {
      'approved-by': 'anyone@example.com',
      'approved': '2026-11-20',
    };
    for (const config of [undefined, '{ nope', '{}', { leadDeveloper: '' }, { leadDeveloper: '  ' }, { leadDeveloper: 42 }])
    {
      assert.equal(briefOf(approved, config), '- [brief.md](brief.md) approved by anyone@example.com on 2026-11-20.', JSON.stringify(config));
    }
  });

  it('accepts the lead developer whatever the case of the email', () =>
  {
    const approved = {
      'approved-by': 'Lead@Example.com',
      'approved': '2026-11-20',
    };
    assert.equal(briefOf(approved, { leadDeveloper: 'lead@example.com' }), '- [brief.md](brief.md) approved by Lead@Example.com on 2026-11-20.');
  });

  it('says so when someone else approved, naming both', () =>
  {
    const approved = {
      'approved-by': 'dev@example.com',
      'approved': '2026-11-20',
    };
    assert.equal(briefOf(approved, { leadDeveloper: 'lead@example.com' }), '- ⚠️ [brief.md](brief.md) is approved by dev@example.com, not the lead developer (lead@example.com).');
  });

  it('reports the first problem only: a missing date before a wrong approver', () =>
  {
    assert.equal(briefOf({ 'approved-by': 'dev@example.com' }, { leadDeveloper: 'lead@example.com' }), NO_DATE);
  });

  it('escapes the emails like the text of the records', () =>
  {
    const approved = {
      'approved-by': 'jane_doe@example.com',
      'approved': '2026-11-20',
    };
    assert.equal(briefOf(approved, { leadDeveloper: 'lead_dev@example.com' }), '- ⚠️ [brief.md](brief.md) is approved by jane\\_doe@example.com, not the lead developer (lead\\_dev@example.com).');
    assert.equal(briefOf(approved), '- [brief.md](brief.md) approved by jane\\_doe@example.com on 2026-11-20.');
  });

  it('adds nothing to the Checks', () =>
  {
    for (const fields of [null, {}, { 'approved-by': 'dev@example.com' }])
    {
      const root = makeRepo();
      if (fields) write(root, '.project/brief.md', entryText(fields, '# Brief'));
      assert.equal(sectionOf(generate(root), CHECKS), '✅ All checks pass.');
    }
  });
});
