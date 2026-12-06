import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { APPROVED, LEAD_CONFIG, entryText } from '../helpers.mjs';
import { ALL_PASS, CHECKS, FULL_PACKAGE, NO_PACKAGE, PACKAGE_LINK, generate, makeRepo, sectionOf, write, writeApprovedStack } from './fixtures.mjs';
import { stackBody } from './records.mjs';


describe('Checks the expected scripts', () =>
{
  const checksOf = (root) => sectionOf(generate(root), CHECKS).split('\n');

  it('lists the scripts of the stack plan that package.json lacks, in the order of its list', () =>
  {
    const root = makeRepo({ config: LEAD_CONFIG });
    writeApprovedStack(root, ['lint', 'build:docs', 'test']);
    write(root, 'package.json', JSON.stringify({ scripts: { lint: 'eslint .' } }));
    assert.deepEqual(checksOf(root), [
      `- ⚠️ ${PACKAGE_LINK} has no \`build:docs\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`test\` script.`,
    ]);
  });

  it('expects only what the stack plan lists, and passes when package.json has it', () =>
  {
    const root = makeRepo({ config: LEAD_CONFIG });
    writeApprovedStack(root, ['lint']);
    write(root, 'package.json', FULL_PACKAGE);
    assert.deepEqual(checksOf(root), [ALL_PASS]);
  });

  it('flags a package.json that is not valid JSON, and a missing one', () =>
  {
    const root = makeRepo({ config: LEAD_CONFIG });
    writeApprovedStack(root);
    write(root, 'package.json', '{ nope');
    assert.deepEqual(checksOf(root), [`- ⚠️ ${PACKAGE_LINK} is not valid JSON.`]);

    rmSync(join(root, 'package.json'));
    assert.deepEqual(checksOf(root), [NO_PACKAGE]);
  });

  it('does not check until the lead developer approved the stack plan', () =>
  {
    const root = makeRepo({ config: LEAD_CONFIG });
    const stack = (fields) => write(root, '.project/stack.md', entryText(fields, stackBody(['lint'])));
    assert.deepEqual(checksOf(root), [ALL_PASS]);

    stack({});
    assert.deepEqual(checksOf(root), [ALL_PASS]);

    stack({ ...APPROVED, 'approved-by': 'dev@example.com' });
    assert.deepEqual(checksOf(root), [ALL_PASS]);

    stack(APPROVED);
    assert.deepEqual(checksOf(root), [NO_PACKAGE]);
  });

  it('expects nothing when the section is empty or missing, even with no package.json', () =>
  {
    const root = makeRepo({ config: LEAD_CONFIG });
    write(root, '.project/stack.md', entryText(APPROVED, stackBody([])));
    assert.deepEqual(checksOf(root), [ALL_PASS]);

    write(root, '.project/stack.md', entryText(APPROVED, '## Stack\n\nNuxt 4.\n'));
    assert.deepEqual(checksOf(root), [ALL_PASS]);
  });

  it('reads one script name per bullet, whatever the marker, and ignores the text around them', () =>
  {
    const root = makeRepo({ config: LEAD_CONFIG });
    write(root, '.project/stack.md', entryText(APPROVED, [
      '## Stack',
      '',
      '- `not-a-script`',
      '',
      '## Expected scripts',
      '',
      'The Machine gate runs:',
      '',
      '- `lint`',
      '* `typecheck` (once)',
      '- no backticks here',
      '',
      '## Harness remodel',
      '',
      '- `also-not-a-script`',
    ].join('\n')));
    assert.deepEqual(checksOf(root), [NO_PACKAGE]);

    write(root, 'package.json', JSON.stringify({ scripts: {} }));
    assert.deepEqual(checksOf(root), [
      `- ⚠️ ${PACKAGE_LINK} has no \`lint\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`typecheck\` script.`,
    ]);
  });
});
