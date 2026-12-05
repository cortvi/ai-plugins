import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { coverageOf, listOf } from './fixtures.mjs';


describe('the titles', () =>
{
  it('reads single, double and backtick quotes, and unescapes quotes', () =>
  {
    assert.deepEqual(listOf([
      'it(\'single\', () => {});',
      'it("double", () => {});',
      'it(`backtick`, () => {});',
      'it(\'it\\\'s escaped\', () => {});',
      'it("a \\"quoted\\" word", () => {});',
      'it(\'has a , comma and a ) bracket\', () => {});',
    ].join('\n')), [
      '- single',
      '- double',
      '- backtick',
      '- it\'s escaped',
      '- a "quoted" word',
      '- has a , comma and a ) bracket',
    ]);
  });

  it('shows what is not a plain string as it is written', () =>
  {
    assert.deepEqual(listOf([
      'it(`lists $value with ${count} options`, () => {});',
      'it(name, () => {});',
      'it(\'a\' + suffix, () => {});',
      'it(getTitle(1, 2), () => {});',
      'describe(`group ${name}`, () => { it(\'inside\', () => {}); });',
    ].join('\n')), [
      '- `lists $value with ${count} options`',
      '- name',
      '- \'a\' + suffix',
      '- getTitle(1, 2)',
      '- `group ${name}`',
      '  - inside',
    ]);
  });

  it('keeps a title over several lines on one line', () =>
  {
    assert.deepEqual(listOf('it(\n  `one\n   two`,\n  () => {},\n);\n'), ['- one two']);
  });

  it('supports .each with an array, a table and a template', () =>
  {
    assert.deepEqual(listOf([
      'it.each([1, 2, 3])(\'returns %i\', (n) => {});',
      'it.each([[1, \'a\'], [2, \'b\']])(\'maps %i to %s\', (n, s) => {});',
      'test.each`',
      '  a | b',
      '  ${1} | ${2}',
      '`(\'adds $a and $b\', ({ a, b }) => {});',
      'describe.each(categories)(\'category $value\', (category) => { it(\'works\', () => {}); });',
      'it.each(cases)(`lists ${x}`, () => {});',
    ].join('\n')), [
      '- returns %i',
      '- maps %i to %s',
      '- adds $a and $b',
      '- category $value',
      '  - works',
      '- `lists ${x}`',
    ]);
  });

  it('marks .only, .skip and .todo, and reads other modifiers', () =>
  {
    assert.deepEqual(listOf([
      'it.only(\'focused\', () => {});',
      'it.skip(\'skipped\', () => {});',
      'it.todo(\'not written yet\');',
      'test.todo(`also a gap`);',
      'describe.skip(\'skipped suite\', () => { it(\'inside\', () => {}); });',
      'describe.only(\'focused suite\', () => {});',
      'it.concurrent(\'in parallel\', async () => {});',
      'it.skipIf(isCi)(\'conditional\', () => {});',
      'it.runIf(isCi).each([1])(\'both %i\', () => {});',
      'it.skip.each([1])(\'skipped each %i\', () => {});',
    ].join('\n')), [
      '- 🎯 **only** · focused',
      '- ⏭️ **skipped** · skipped',
      '- 📝 **todo** · not written yet',
      '- 📝 **todo** · also a gap',
      '- ⏭️ **skipped** · skipped suite',
      '  - inside',
      '- 🎯 **only** · focused suite',
      '- in parallel',
      '- conditional',
      '- both %i',
      '- ⏭️ **skipped** · skipped each %i',
    ]);
  });

  it('reads Playwright\'s test.describe as a suite, with its modifiers, and not test.describe.configure', () =>
  {
    assert.deepEqual(listOf([
      'test.describe(\'plain\', () => { test(\'a\', async ({ page }) => {}); });',
      'test.describe.only(\'focused\', () => {});',
      'test.describe.skip(\'skipped\', () => { test(\'inside\', () => {}); });',
      'test.describe.fixme(\'broken\', () => {});',
      'test.describe.serial(\'in order\', () => { test(\'b\', () => {}); });',
      'test.describe.parallel(\'together\', () => {});',
      'test.describe.serial.only(\'both\', () => {});',
      'test.describe(`template ${name}`, () => {});',
      'test.describe.configure({ mode: \'serial\' });',
    ].join('\n')), [
      '- plain',
      '  - a',
      '- 🎯 **only** · focused',
      '- ⏭️ **skipped** · skipped',
      '  - inside',
      '- 🔧 **fixme** · broken',
      '- in order',
      '  - b',
      '- together',
      '- 🎯 **only** · both',
      '- `template ${name}`',
    ]);
  });

  it('reads test.fixme(\'title\') as a test that is a gap, and test.fail and test.slow as tests', () =>
  {
    assert.deepEqual(listOf([
      'test.describe(\'suite\', () =>',
      '{',
      '  test.fixme(\'not working yet\', async () => {});',
      '  test.fixme(`also not working`, async () => {});',
      '  test.fail(\'known to fail\', async () => {});',
      '  test.slow(\'takes long\', async () => {});',
      '  test.skip(\'skipped\', async () => {});',
      '});',
    ].join('\n')), [
      '- suite',
      '  - 🔧 **fixme** · not working yet',
      '  - 🔧 **fixme** · also not working',
      '  - known to fail',
      '  - takes long',
      '  - ⏭️ **skipped** · skipped',
    ]);
  });

  it('lists test.fixme titles under Gaps with the suites above them', () =>
  {
    const text = coverageOf('test.describe(\'outer\', () => { test.fixme(\'first gap\', () => {}); test.describe.fixme(\'whole suite\', () => { test(\'x\', () => {}); }); });\ntest.fixme(\'second gap\', () => {});\n');

    assert.match(text, /\n### 🧪 \[tests\/a\.test\.ts\]\(\.\.\/tests\/a\.test\.ts\)\n\n- 🔧 \*\*fixme\*\* · outer › first gap\n- 🔧 \*\*fixme\*\* · second gap\n\n## 📁 /);
  });

  it('does not read the conditional form of test.skip, fixme, fail and slow as a test', () =>
  {
    assert.deepEqual(listOf([
      'test(\'responsive\', async ({ page }) =>',
      '{',
      '  test.skip(width < 800, \'mobile only\');',
      '  test.fixme(browserName === \'firefox\', \'not on Firefox\');',
      '  test.fail(({ browserName }) => browserName === \'webkit\', \'known on WebKit\');',
      '  test.slow();',
      '  test.skip();',
      '  test.fixme(true);',
      '  await test.step(\'a step\', async () => {});',
      '});',
      'test.skip(({ isMobile }) => isMobile, \'desktop only\');',
    ].join('\n')), ['- responsive']);
  });

  it('keeps Vitest titles that are not plain strings, for it and for test without a modifier', () =>
  {
    assert.deepEqual(listOf('it.skip(name, () => {});\ntest(name, () => {});\n'), ['- ⏭️ **skipped** · name', '- name']);
  });

  it('says when there are no describe, it or test calls', () =>
  {
    assert.match(coverageOf('const x = 1;\n'), /\nNo `describe`, `it` or `test` calls found\.\n/);
  });
});
