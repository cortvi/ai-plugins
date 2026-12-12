import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { APPROVED } from '../helpers.mjs';
import { kickoffOf, makeRepo } from './fixtures.mjs';


describe('Kickoff with several lead developers', () =>
{
  const LEADS = ['lead@example.com', 'second@example.com'];
  const config = (leadDeveloper) => ({
    leadDeveloper,
    techLead: LEADS,
  });
  // The brief's bullet, in a repo whose brief is approved by this email (the harness fit is not written):
  const briefBulletBy = (email, leadDeveloper = LEADS) => kickoffOf(makeRepo(), {
    brief: {
      ...APPROVED,
      'approved-by': email,
    },
    config: config(leadDeveloper),
  })[0];

  it('accepts an approval by the first or by the second, whatever the case of the email', () =>
  {
    assert.equal(briefBulletBy('lead@example.com'), '- [brief.md](brief.md) approved by lead@example.com on 2026-11-20.');
    assert.equal(briefBulletBy('second@example.com'), '- [brief.md](brief.md) approved by second@example.com on 2026-11-20.');
    assert.equal(briefBulletBy('Second@Example.com'), '- [brief.md](brief.md) approved by Second@Example.com on 2026-11-20.');
  });

  it('says that someone else approved, naming every lead developer', () =>
  {
    assert.equal(briefBulletBy('dev@example.com'), '- ⚠️ [brief.md](brief.md) is approved by dev@example.com, not a lead developer (lead@example.com, second@example.com).');
  });

  it('trims the emails and ignores the blank ones', () =>
  {
    assert.equal(briefBulletBy('second@example.com', ['', ' second@example.com ']), '- [brief.md](brief.md) approved by second@example.com on 2026-11-20.');
    assert.equal(briefBulletBy('dev@example.com', ['', ' second@example.com ']), '- ⚠️ [brief.md](brief.md) is approved by dev@example.com, not a lead developer (second@example.com).');
  });

  it('names nobody when the list is empty or all blank', () =>
  {
    for (const leadDeveloper of [[], ['', '  ']])
    {
      assert.equal(briefBulletBy('lead@example.com', leadDeveloper), '- ⚠️ [brief.md](brief.md) is approved by lead@example.com, but [`.project/config.json`](config.json) names no lead developer.', JSON.stringify(leadDeveloper));
    }
  });
});
