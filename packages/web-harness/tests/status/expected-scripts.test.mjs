import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CHECKS, PACKAGE_LINK, generate, makeRepo, sectionOf, write, writeApprovedStack } from './fixtures.mjs';
import { APPROVED, entryText, stackBody } from './records.mjs';


describe('Checks the expected scripts', () =>
{
  const PASS = '✅ All checks pass.';
  const NO_PACKAGE = '- ⚠️ No package.json at the project root.';

  // The Checks of a repo whose package.json has no scripts and whose stack.md has these frontmatter fields (none: no
  // stack.md) and expects these scripts:
  const checksOf = (fields, scripts = ['lint']) =>
  {
    const root = makeRepo();
    write(root, 'package.json', JSON.stringify({ scripts: {} }));
    if (fields) write(root, '.project/stack.md', entryText(fields, stackBody(scripts)));
    return sectionOf(generate(root), CHECKS).split('\n');
  };

  it('takes the list from the Expected scripts of the stack plan', () =>
  {
    const root = makeRepo();
    writeApprovedStack(root, ['lint', 'build:docs']);
    write(root, 'package.json', JSON.stringify({ scripts: { lint: 'eslint .' } }));
    assert.deepEqual(sectionOf(generate(root), CHECKS).split('\n'), [`- ⚠️ ${PACKAGE_LINK} has no \`build:docs\` script.`]);
  });

  it('expects only what the stack plan lists', () =>
  {
    const root = makeRepo();
    writeApprovedStack(root, ['lint']);
    write(root, 'package.json', JSON.stringify({ scripts: { lint: 'eslint .' } }));
    assert.equal(sectionOf(generate(root), CHECKS), PASS);
  });

  it('does not check without a stack plan', () =>
  {
    assert.deepEqual(checksOf(null), [PASS]);
  });

  it('does not check a stack plan that is not approved', () =>
  {
    assert.deepEqual(checksOf({}), [PASS]);
    assert.deepEqual(checksOf({ 'approved-by': 'lead@example.com' }), [PASS]);
    assert.deepEqual(checksOf({ 'approved-by': '', 'approved': '2026-11-20' }), [PASS]);
  });

  it('does not check a stack plan approved by someone other than the lead developer', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', JSON.stringify({ leadDeveloper: 'lead@example.com' }));
    write(root, '.project/stack.md', entryText({ ...APPROVED, 'approved-by': 'dev@example.com' }, stackBody(['lint'])));
    assert.equal(sectionOf(generate(root), CHECKS), PASS);

    write(root, '.project/stack.md', entryText(APPROVED, stackBody(['lint'])));
    assert.equal(sectionOf(generate(root), CHECKS), NO_PACKAGE);
  });

  it('checks once the stack plan is approved', () =>
  {
    assert.deepEqual(checksOf(APPROVED), [`- ⚠️ ${PACKAGE_LINK} has no \`lint\` script.`]);
  });

  it('expects nothing when the section is empty or missing, even with no package.json', () =>
  {
    assert.deepEqual(checksOf(APPROVED, []), [PASS]);

    const root = makeRepo();
    write(root, '.project/stack.md', entryText(APPROVED, '## Stack\n\nNuxt 4.\n'));
    assert.equal(sectionOf(generate(root), CHECKS), PASS);
  });

  it('reads one script name per bullet, whatever the marker, and ignores the text around them', () =>
  {
    const root = makeRepo();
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
      '## Remodel',
      '',
      '- `also-not-a-script`',
    ].join('\n')));
    assert.equal(sectionOf(generate(root), CHECKS), NO_PACKAGE);

    write(root, 'package.json', JSON.stringify({ scripts: {} }));
    assert.deepEqual(sectionOf(generate(root), CHECKS).split('\n'), [
      `- ⚠️ ${PACKAGE_LINK} has no \`lint\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`typecheck\` script.`,
    ]);
  });
});
