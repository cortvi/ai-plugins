import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeRepo } from '../helpers.mjs';
import { BRIEF, CONFIG, SETUP_CONFIG, approvedBy, check, setProject } from './fixtures.mjs';


describe('kickoff-gate with several leads', () =>
{
  const SECOND = 'second@example.com';
  const NO_TECH_LEAD = `${CONFIG} names no techLead.`;

  // The project is rewritten for each case, as a new repo costs more than the check:
  const root = makeRepo();

  const checkWith = (files) =>
  {
    setProject(root, files);

    return check(root, `${root}/src/app.js`);
  };

  it('passes when the second lead developer approved both files', () =>
  {
    const reason = checkWith({
      brief: approvedBy(SECOND),
      fit: approvedBy(SECOND.toUpperCase()),
      config: {
        ...SETUP_CONFIG,
        leadDeveloper: [...SETUP_CONFIG.leadDeveloper, SECOND],
      },
    });

    assert.equal(reason, null, reason);
  });

  it('asks, naming every lead developer, when someone else approved', () =>
  {
    const reason = checkWith({
      brief: approvedBy('dev@example.com'),
      config: {
        ...SETUP_CONFIG,
        leadDeveloper: [...SETUP_CONFIG.leadDeveloper, SECOND],
      },
    });

    assert.notEqual(reason, null);
    assert.ok(reason.includes(`${BRIEF} is approved by dev@example.com, not a lead developer (lead@example.com, ${SECOND}).`), reason);
  });

  it('passes with several tech leads', () =>
  {
    const reason = checkWith({
      config: {
        ...SETUP_CONFIG,
        techLead: [...SETUP_CONFIG.techLead, SECOND],
      },
    });

    assert.equal(reason, null, reason);
  });

  it('asks when the lead developer is a string: it names nobody', () =>
  {
    const reason = checkWith({
      config: {
        ...SETUP_CONFIG,
        leadDeveloper: 'lead@example.com',
      },
    });

    assert.notEqual(reason, null);
    assert.ok(reason.includes(`${BRIEF} is approved by lead@example.com, but ${CONFIG} names no lead developer.`), reason);
  });

  it('asks when the lead developer is an empty list: it names nobody', () =>
  {
    const reason = checkWith({
      config: {
        ...SETUP_CONFIG,
        leadDeveloper: [],
      },
    });

    assert.notEqual(reason, null);
    assert.ok(reason.includes('names no lead developer'), reason);
    assert.ok(!reason.includes(NO_TECH_LEAD), reason);
  });
});
