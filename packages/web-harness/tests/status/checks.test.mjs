import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { CHECKS, FULL_PACKAGE, PACKAGE_LINK, generate, makeRepo, sectionOf, write, writeApprovedStack } from './fixtures.mjs';


describe('Checks', () =>
{
  it('lists the package.json scripts that are missing', () =>
  {
    const root = makeRepo();
    writeApprovedStack(root);
    write(root, 'package.json', JSON.stringify({ scripts: { lint: 'eslint .' } }));
    assert.deepEqual(sectionOf(generate(root), CHECKS).split('\n'), [
      `- ⚠️ ${PACKAGE_LINK} has no \`lint:fix\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`typecheck\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`test\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`test:e2e\` script.`,
    ]);
  });

  it('flags a package.json that is not valid JSON, and a missing one', () =>
  {
    const root = makeRepo();
    writeApprovedStack(root);
    write(root, 'package.json', '{ nope');
    assert.equal(sectionOf(generate(root), CHECKS), `- ⚠️ ${PACKAGE_LINK} is not valid JSON.`);
    rmSync(join(root, 'package.json'));
    assert.equal(sectionOf(generate(root), CHECKS), '- ⚠️ No package.json at the project root.');
  });

  it('passes when the scripts are all there', () =>
  {
    const root = makeRepo();
    writeApprovedStack(root);
    write(root, 'package.json', FULL_PACKAGE);
    assert.equal(sectionOf(generate(root), CHECKS), '✅ All checks pass.');
  });
});
