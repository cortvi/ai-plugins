import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { APPROVED, LEAD_CONFIG } from '../helpers.mjs';
import { NO_BRIEF, NO_FIT, NO_TECH_LEAD, kickoffOf, makeRepo } from './fixtures.mjs';


describe('Kickoff', () =>
{
  const APPROVED_LINE = 'approved by lead@example.com on 2026-11-20.';
  // Each file of the kickoff, brief first as in its section, with its lines. The two files are checked the same way, so a run gives both bullets for
  // the same frontmatter fields, one run costing more than the check:
  const FILES = [
    { file: 'brief.md', missing: NO_BRIEF },
    { file: 'harness-fit.md', missing: NO_FIT },
  ].map(({ file, missing }) =>
  {
    const link = `[${file}](${file})`;

    return {
      link,
      missing,
      awaiting: `- ⚠️ ${link} awaits the lead developer's approval.`,
      noDate: `- ⚠️ ${link} has no valid approval date.`,
      noLead: (email) => `- ⚠️ ${link} is approved by ${email}, but [\`.project/config.json\`](config.json) names no lead developer.`,
    };
  });

  // The bullets of the Kickoff section of a repo where both files have these frontmatter fields (null: no file, a string: its text) and the config is this one:
  const bulletsOf = (root, fields, config = null) => kickoffOf(root, {
    brief: fields,
    fit: fields,
    config,
  });

  // Asserts each file's bullet is the line `expected` gives for it:
  const assertBullets = (bullets, expected, message) =>
  {
    for (const [index, file] of FILES.entries()) assert.equal(bullets[index], expected(file), `${message} ${file.link}`);
  };

  it('says what is missing when there is no file', () =>
  {
    assertBullets(bulletsOf(makeRepo(), null), ({ missing }) => missing, 'no file');
  });

  it('awaits the approval when approved-by is empty or missing, whatever the date says, or the file has no frontmatter', () =>
  {
    const root = makeRepo();
    for (const fields of [
      {
        'approved-by': '',
        'approved': '',
      },
      {
        'approved-by': '',
        'approved': '2026-11-20',
      },
      { approved: '2026-11-20' },
      {},
      '# Brief\n',
    ])
    {
      assertBullets(bulletsOf(root, fields), ({ awaiting }) => awaiting, JSON.stringify(fields));
    }
  });

  it('has no valid approval date when approved is empty, missing or not a date', () =>
  {
    const root = makeRepo();
    for (const approved of ['', undefined, '20/11/2026', '2026-11-20T10:00'])
    {
      assertBullets(bulletsOf(root, { ...APPROVED, approved }), ({ noDate }) => noDate, String(approved));
    }
  });

  it('names who approved and when', () =>
  {
    assertBullets(bulletsOf(makeRepo(), APPROVED, LEAD_CONFIG), ({ link }) => `- ${link} ${APPROVED_LINE}`, 'approved');
  });

  it('does not count an approval while the config names no lead developer: no file, unreadable, an empty list, blank emails or not a list', () =>
  {
    const root = makeRepo();
    for (const config of [null, '{ nope', {}, { leadDeveloper: [] }, { leadDeveloper: ['', '  '] }, { leadDeveloper: 'lead@example.com' }, { leadDeveloper: 42 }])
    {
      assertBullets(bulletsOf(root, APPROVED, config), ({ noLead }) => noLead('lead@example.com'), JSON.stringify(config));
    }
  });

  it('accepts the lead developer whatever the case of the email, and says so when someone else approved, naming both', () =>
  {
    const root = makeRepo();
    assertBullets(bulletsOf(root, { ...APPROVED, 'approved-by': 'Lead@Example.com' }, LEAD_CONFIG), ({ link }) => `- ${link} approved by Lead@Example.com on 2026-11-20.`, 'case');
    assertBullets(bulletsOf(root, { ...APPROVED, 'approved-by': 'dev@example.com' }, LEAD_CONFIG), ({ link }) => `- ⚠️ ${link} is approved by dev@example.com, not a lead developer (lead@example.com).`, 'someone else');
  });

  it('reports the first problem only: a missing date before a wrong approver', () =>
  {
    assertBullets(bulletsOf(makeRepo(), { 'approved-by': 'dev@example.com' }, LEAD_CONFIG), ({ noDate }) => noDate, 'date first');
  });

  it('reports a missing lead developer before a wrong approver', () =>
  {
    assertBullets(bulletsOf(makeRepo(), { ...APPROVED, 'approved-by': 'dev@example.com' }), ({ noLead }) => noLead('dev@example.com'), 'lead first');
  });

  it('escapes the emails like the text of the records', () =>
  {
    const fields = { ...APPROVED, 'approved-by': 'jane_doe@example.com' };
    assertBullets(bulletsOf(makeRepo(), fields, { leadDeveloper: ['lead_dev@example.com'] }), ({ link }) => `- ⚠️ ${link} is approved by jane\\_doe@example.com, not a lead developer (lead\\_dev@example.com).`, 'not a lead');
    assertBullets(bulletsOf(makeRepo(), fields), ({ noLead }) => noLead('jane\\_doe@example.com'), 'no lead');
  });

  // A config that names the lead developer and the tech lead, so only the files' bullets show:
  const SETUP_CONFIG = { ...LEAD_CONFIG, techLead: LEAD_CONFIG.leadDeveloper };

  it('keeps the two bullets independent: each shows its own file, brief first', () =>
  {
    const root = makeRepo();
    assert.deepEqual(kickoffOf(root, {
      fit: APPROVED,
      config: SETUP_CONFIG,
    }), [NO_BRIEF, `- [harness-fit.md](harness-fit.md) ${APPROVED_LINE}`]);
    assert.deepEqual(kickoffOf(root, {
      brief: APPROVED,
      fit: {},
      config: SETUP_CONFIG,
    }), [`- [brief.md](brief.md) ${APPROVED_LINE}`, "- ⚠️ [harness-fit.md](harness-fit.md) awaits the lead developer's approval."]);
  });

  it('adds a last bullet while the config names no tech lead: missing, an empty list, blank emails or not a list', () =>
  {
    const root = makeRepo();
    for (const techLead of [undefined, [], ['', '  '], 'lead@example.com', 42])
    {
      const bullets = kickoffOf(root, {
        brief: APPROVED,
        fit: APPROVED,
        config: { ...LEAD_CONFIG, techLead },
      });
      assert.deepEqual(bullets.slice(2), [NO_TECH_LEAD], String(techLead));
    }
  });
});
