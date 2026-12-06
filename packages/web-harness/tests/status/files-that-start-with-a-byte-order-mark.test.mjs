import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { APPROVED, LEAD_CONFIG, entryText } from '../helpers.mjs';
import { ALL_PASS, ASSUMPTIONS, CHECKS, DECISIONS, EXPECTED_SCRIPTS, FULL_PACKAGE, WAITING, generate, makeRepo, sectionOf, write } from './fixtures.mjs';
import { RECORDS, stackBody } from './records.mjs';


describe('files that start with a byte order mark', () =>
{
  const BOM = '﻿';

  it('reads config.json, package.json and the entries, as PowerShell 5.1 writes them', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', `${BOM}${JSON.stringify({ ...LEAD_CONFIG, roles: [{ roleType: 'copywriter', identifier: 'jane@example.com' }] })}`);
    write(root, 'package.json', `${BOM}${FULL_PACKAGE}`);
    write(root, '.project/stack.md', `${BOM}${entryText(APPROVED, stackBody(EXPECTED_SCRIPTS))}`);
    write(root, '.project/questions/20261110-tone.md', `${BOM}${entryText({ ...RECORDS.question.fields, id: '20261110-tone', to: 'copywriter', blocking: 'true' }, RECORDS.question.body)}`);
    write(root, '.project/assumptions/20261113-hero.md', `${BOM}${entryText({ ...RECORDS.assumption.fields, to: 'copywriter' }, RECORDS.assumption.body)}`);
    write(root, '.project/decisions/20261101-grid.md', `${BOM}${entryText({ ...RECORDS.decision.fields, id: '20261101-grid', title: 'Twelve column grid' }, RECORDS.decision.body)}`);
    const status = generate(root);

    assert.equal(sectionOf(status, CHECKS), ALL_PASS);
    assert.match(sectionOf(status, WAITING), /^### 👤 copywriter \(jane@example\.com\)\n\n- 🚨 \*\*Blocking\*\* · \[20261110-tone\]\(questions\/20261110-tone\.md\)\\\n {2}Is the tone formal\?/);
    assert.match(sectionOf(status, ASSUMPTIONS), /^- \[20261113-hero\]\(assumptions\/20261113-hero\.md\) · by conductor · confirms: \*\*copywriter \(jane@example\.com\)\*\*\\\n {2}Placeholder hero copy\./);
    assert.equal(sectionOf(status, DECISIONS), '- [20261101-grid](decisions/20261101-grid.md) · Twelve column grid');
  });
});
