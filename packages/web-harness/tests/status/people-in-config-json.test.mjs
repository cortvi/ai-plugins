import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { APPROVED, LEAD_CONFIG } from '../helpers.mjs';
import { ALL_PASS, CHECKS, NO_TECH_LEAD, generate, kickoffOf, makeRepo, sectionOf } from './fixtures.mjs';


describe('techLead and leadDeveloper in config.json', () =>
{
  const NOT_A_LIST = (key) => `- ⚠️ \`${key}\` in [\`.project/config.json\`](config.json) is not a list of git emails.`;
  const NO_LEAD = '- ⚠️ [brief.md](brief.md) is approved by lead@example.com, but [`.project/config.json`](config.json) names no lead developer.';

  const checksOf = (config) => sectionOf(generate(makeRepo({ config })), CHECKS).split('\n');
  // The bullets of the Kickoff section, with an approved brief:
  const bulletsOf = (config) => kickoffOf(makeRepo(), {
    brief: APPROVED,
    fit: APPROVED,
    config,
  });

  it('flags a value that is not a list of strings, for each key', () =>
  {
    for (const key of ['techLead', 'leadDeveloper'])
    {
      for (const value of ['lead@example.com', '', 42, null, { email: 'lead@example.com' }, ['lead@example.com', 42]])
      {
        assert.deepEqual(checksOf({ [key]: value }), [NOT_A_LIST(key)], `${key}: ${JSON.stringify(value)}`);
      }
    }
  });

  it('flags both keys when neither is a list', () =>
  {
    assert.deepEqual(checksOf({
      techLead: 'lead@example.com',
      leadDeveloper: 'lead@example.com',
    }), [NOT_A_LIST('techLead'), NOT_A_LIST('leadDeveloper')]);
  });

  it('flags nothing for a missing key, an empty list or a list of emails', () =>
  {
    assert.deepEqual(checksOf({}), [ALL_PASS]);
    assert.deepEqual(checksOf({
      techLead: [],
      leadDeveloper: ['', '  '],
    }), [ALL_PASS]);
    assert.deepEqual(checksOf({
      techLead: ['a@example.com', 'b@example.com'],
      leadDeveloper: ['a@example.com'],
    }), [ALL_PASS]);
  });

  it('counts a techLead that is a string as nobody: the Kickoff section adds its bullet', () =>
  {
    const bullets = bulletsOf({
      ...LEAD_CONFIG,
      techLead: 'lead@example.com',
    });

    assert.equal(bullets.at(-1), NO_TECH_LEAD);
  });

  it('counts a techLead that is an empty list as nobody, and any listed email as a tech lead', () =>
  {
    assert.equal(bulletsOf({
      ...LEAD_CONFIG,
      techLead: [],
    }).at(-1), NO_TECH_LEAD);
    assert.equal(bulletsOf({
      ...LEAD_CONFIG,
      techLead: ['', 'tech@example.com'],
    }).length, 2);
  });

  it('counts a leadDeveloper that is a string as nobody: the approval does not count', () =>
  {
    const bullets = bulletsOf({
      techLead: ['lead@example.com'],
      leadDeveloper: 'lead@example.com',
    });

    assert.equal(bullets[0], NO_LEAD);
  });
});
