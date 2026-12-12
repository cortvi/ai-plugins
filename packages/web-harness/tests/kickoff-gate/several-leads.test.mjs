import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decisionOf, makeRepo, reasonOf } from '../helpers.mjs';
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
    const result = check(root, `${root}/src/app.js`);

    assert.equal(result.status, 0);

    return result;
  };

  it('passes when the second lead developer approved both files', () =>
  {
    const result = checkWith({
      brief: approvedBy(SECOND),
      fit: approvedBy(SECOND.toUpperCase()),
      config: {
        ...SETUP_CONFIG,
        leadDeveloper: [...SETUP_CONFIG.leadDeveloper, SECOND],
      },
    });

    assert.equal(decisionOf(result), null, reasonOf(result));
  });

  it('asks, naming every lead developer, when someone else approved', () =>
  {
    const result = checkWith({
      brief: approvedBy('dev@example.com'),
      config: {
        ...SETUP_CONFIG,
        leadDeveloper: [...SETUP_CONFIG.leadDeveloper, SECOND],
      },
    });
    const reason = reasonOf(result);

    assert.equal(decisionOf(result), 'ask');
    assert.ok(reason.includes(`${BRIEF} is approved by dev@example.com, not a lead developer (lead@example.com, ${SECOND}).`), reason);
  });

  it('passes with several tech leads', () =>
  {
    const result = checkWith({
      config: {
        ...SETUP_CONFIG,
        techLead: [...SETUP_CONFIG.techLead, SECOND],
      },
    });

    assert.equal(decisionOf(result), null, reasonOf(result));
  });

  it('asks when the lead developer is a string: it names nobody', () =>
  {
    const result = checkWith({
      config: {
        ...SETUP_CONFIG,
        leadDeveloper: 'lead@example.com',
      },
    });
    const reason = reasonOf(result);

    assert.equal(decisionOf(result), 'ask');
    assert.ok(reason.includes(`${BRIEF} is approved by lead@example.com, but ${CONFIG} names no lead developer.`), reason);
  });

  it('asks when the lead developer is an empty list: it names nobody', () =>
  {
    const result = checkWith({
      config: {
        ...SETUP_CONFIG,
        leadDeveloper: [],
      },
    });
    const reason = reasonOf(result);

    assert.equal(decisionOf(result), 'ask');
    assert.ok(reason.includes('names no lead developer'), reason);
    assert.ok(!reason.includes(NO_TECH_LEAD), reason);
  });
});
