import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { APPROVED, LEAD_CONFIG } from '../helpers.mjs';
import { NO_BRIEF, NO_FIT, NO_TECH_LEAD, kickoffOf, makeRepo } from './fixtures.mjs';


describe('Kickoff', () =>
{
  const APPROVED_LINE = 'approved by lead@example.com on 2026-11-20.';
  // Each file of the kickoff: its option in `kickoffOf`, its file name, its bullet's position in the section and the line that says it is missing:
  const FILES = [
    {
      name: 'brief',
      file: 'brief.md',
      index: 0,
      missing: NO_BRIEF,
    },
    {
      name: 'fit',
      file: 'harness-fit.md',
      index: 1,
      missing: NO_FIT,
    },
  ];

  for (const { name, file, index, missing } of FILES)
  {
    describe(`the ${name}`, () =>
    {
      const link = `[${file}](${file})`;
      const AWAITING = `- ⚠️ ${link} awaits the lead developer's approval.`;
      const NO_DATE = `- ⚠️ ${link} has no valid approval date.`;
      const noLead = (email) => `- ⚠️ ${link} is approved by ${email}, but [\`.project/config.json\`](config.json) names no lead developer.`;

      // The bullet of this file, in a repo where it has these frontmatter fields (null: no file, a string: its text) and the
      // config is this one:
      const bulletOf = (root, fields, config = null) => kickoffOf(root, {
        [name]: fields,
        config,
      })[index];

      it('says what is missing when there is no file', () =>
      {
        assert.equal(bulletOf(makeRepo(), null), missing);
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
          assert.equal(bulletOf(root, fields), AWAITING, JSON.stringify(fields));
        }
      });

      it('has no valid approval date when approved is empty, missing or not a date', () =>
      {
        const root = makeRepo();
        for (const approved of ['', undefined, '20/11/2026', '2026-11-20T10:00'])
        {
          assert.equal(bulletOf(root, { ...APPROVED, approved }), NO_DATE, String(approved));
        }
      });

      it('names who approved and when', () =>
      {
        assert.equal(bulletOf(makeRepo(), APPROVED, LEAD_CONFIG), `- ${link} ${APPROVED_LINE}`);
      });

      it('does not count an approval while the config names no lead developer: no file, unreadable, an empty list, blank emails or not a list', () =>
      {
        const root = makeRepo();
        for (const config of [null, '{ nope', {}, { leadDeveloper: [] }, { leadDeveloper: ['', '  '] }, { leadDeveloper: 'lead@example.com' }, { leadDeveloper: 42 }])
        {
          assert.equal(bulletOf(root, APPROVED, config), noLead('lead@example.com'), JSON.stringify(config));
        }
      });

      it('accepts the lead developer whatever the case of the email, and says so when someone else approved, naming both', () =>
      {
        const root = makeRepo();
        assert.equal(bulletOf(root, { ...APPROVED, 'approved-by': 'Lead@Example.com' }, LEAD_CONFIG), `- ${link} approved by Lead@Example.com on 2026-11-20.`);
        assert.equal(bulletOf(root, { ...APPROVED, 'approved-by': 'dev@example.com' }, LEAD_CONFIG), `- ⚠️ ${link} is approved by dev@example.com, not a lead developer (lead@example.com).`);
      });

      it('reports the first problem only: a missing date before a wrong approver', () =>
      {
        assert.equal(bulletOf(makeRepo(), { 'approved-by': 'dev@example.com' }, LEAD_CONFIG), NO_DATE);
      });

      it('reports a missing lead developer before a wrong approver', () =>
      {
        assert.equal(bulletOf(makeRepo(), { ...APPROVED, 'approved-by': 'dev@example.com' }), noLead('dev@example.com'));
      });

      it('escapes the emails like the text of the records', () =>
      {
        const fields = { ...APPROVED, 'approved-by': 'jane_doe@example.com' };
        assert.equal(bulletOf(makeRepo(), fields, { leadDeveloper: ['lead_dev@example.com'] }), `- ⚠️ ${link} is approved by jane\\_doe@example.com, not a lead developer (lead\\_dev@example.com).`);
        assert.equal(bulletOf(makeRepo(), fields), noLead('jane\\_doe@example.com'));
      });
    });
  }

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
