import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { LEAD_CONFIG } from '../helpers.mjs';
import { ALL_PASS, CHECKS, FULL_PACKAGE, NO_PACKAGE, PACKAGE_LINK, generate, makeRepo, sectionOf, write } from './fixtures.mjs';


describe('Checks the expected scripts', () =>
{
  const NOT_A_LIST = '- ⚠️ `expectedScripts` in [`.project/config.json`](config.json) is not a list of script names.';

  const checksOf = (root) => sectionOf(generate(root), CHECKS).split('\n');
  // A repo whose config expects these scripts (`expectedScripts` is left out when undefined):
  const repoExpecting = (expectedScripts) => makeRepo({ config: { ...LEAD_CONFIG, expectedScripts } });

  it('expects nothing when the key is missing or the list is empty, even with no package.json', () =>
  {
    assert.deepEqual(checksOf(makeRepo({ config: LEAD_CONFIG })), [ALL_PASS]);
    assert.deepEqual(checksOf(repoExpecting([])), [ALL_PASS]);
  });

  it('lists the scripts of the config that package.json lacks, in the order of its list', () =>
  {
    const root = repoExpecting(['lint', 'build:docs', 'test']);
    write(root, 'package.json', JSON.stringify({ scripts: { lint: 'eslint .' } }));
    assert.deepEqual(checksOf(root), [
      `- ⚠️ ${PACKAGE_LINK} has no \`build:docs\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`test\` script.`,
    ]);
  });

  it('passes when package.json has every script the config lists', () =>
  {
    const root = repoExpecting(['lint', 'test']);
    write(root, 'package.json', FULL_PACKAGE);
    assert.deepEqual(checksOf(root), [ALL_PASS]);
  });

  it('flags an expectedScripts that is not a list, and checks nothing else of it', () =>
  {
    for (const expectedScripts of ['lint', { lint: true }, 42, null])
    {
      assert.deepEqual(checksOf(repoExpecting(expectedScripts)), [NOT_A_LIST], JSON.stringify(expectedScripts));
    }
  });

  it('flags an entry that is not a non-empty string, and checks nothing else of the list', () =>
  {
    const root = repoExpecting(['lint', 42]);
    write(root, 'package.json', JSON.stringify({ scripts: {} }));
    assert.deepEqual(checksOf(root), [NOT_A_LIST]);

    assert.deepEqual(checksOf(repoExpecting(['lint', ''])), [NOT_A_LIST]);
    assert.deepEqual(checksOf(repoExpecting([['lint']])), [NOT_A_LIST]);
  });

  it('flags a package.json that is not valid JSON, and a missing one', () =>
  {
    const root = repoExpecting(['lint']);
    write(root, 'package.json', '{ nope');
    assert.deepEqual(checksOf(root), [`- ⚠️ ${PACKAGE_LINK} is not valid JSON.`]);

    rmSync(join(root, 'package.json'));
    assert.deepEqual(checksOf(root), [NO_PACKAGE]);
  });
});
