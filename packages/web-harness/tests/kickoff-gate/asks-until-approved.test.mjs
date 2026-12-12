import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { LEAD_CONFIG, decisionOf, makeRepo, reasonOf, writeFile } from '../helpers.mjs';
import { AWAITING, BRIEF, CONFIG, SETUP_CONFIG, FIT, check, setProject } from './fixtures.mjs';

const NO_TECH_LEAD = `${CONFIG} names no techLead.`;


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
      assert.ok(!reason.includes(FIT), reason);
    });
  }

  it('names both files when neither is approved', () =>
  {
    const result = checkWith({
      brief: null,
      fit: AWAITING,
    });
    const reason = reasonOf(result);

    assert.equal(decisionOf(result), 'ask');
    assert.ok(reason.includes(BRIEF), reason);
    assert.ok(reason.includes(FIT), reason);
  });

  it('names only the config when it is not valid JSON, as no approval counts without its lead developer', () =>
  {
    setProject(root);
    writeFile(join(root, CONFIG), '{ "leadDeveloper": ["lead@example.com"], }');
    const result = check(root, `${root}/src/app.js`);
    const reason = reasonOf(result);

    assert.equal(decisionOf(result), 'ask');
    assert.ok(reason.includes(CONFIG), reason);
    assert.ok(!reason.includes(BRIEF), reason);
  });

  // Each way the config names no tech lead:
  for (const [label, techLead] of [['missing', undefined], ['an empty list', []], ['a list of blank emails', ['', '  ']], ['a string', 'lead@example.com'], ['a list with a number', [42]]])
  {
    it(`asks when the tech lead is ${label}, though both files are approved`, () =>
    {
      const result = checkWith({ config: { ...SETUP_CONFIG, techLead } });
      const reason = reasonOf(result);

      assert.equal(decisionOf(result), 'ask');
      assert.ok(reason.includes(NO_TECH_LEAD), reason);
      assert.ok(!reason.includes(BRIEF), reason);
      assert.ok(!reason.includes(FIT), reason);
    });
  }

  it('asks when there is no config', () =>
  {
    const result = checkWith({ config: null });
    const reason = reasonOf(result);

    assert.equal(decisionOf(result), 'ask');
    assert.ok(reason.includes(NO_TECH_LEAD), reason);
  });

  it('names the tech lead before the files when both apply', () =>
  {
    const result = checkWith({
      brief: null,
      fit: AWAITING,
      config: LEAD_CONFIG,
    });
    const reason = reasonOf(result);

    assert.equal(decisionOf(result), 'ask');
    assert.ok(reason.startsWith(`Change work waits for the project setup: ${NO_TECH_LEAD} `), reason);
    assert.ok(reason.indexOf(NO_TECH_LEAD) < reason.indexOf(BRIEF), reason);
    assert.ok(reason.indexOf(BRIEF) < reason.indexOf(FIT), reason);
  });

  it('passes once both are approved and a tech lead is named', () =>
  {
    const result = checkWith();

    assert.equal(decisionOf(result), null, reasonOf(result));
  });
});
