import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { listOf } from './fixtures.mjs';


describe('the nesting', () =>
{
  it('follows the describe blocks, however deep, and returns to the parent after each', () =>
  {
    assert.deepEqual(listOf([
      'describe(\'outer\', () =>',
      '{',
      '  it(\'first\', () => { expect(sum(1, 2)).toBe(3); });',
      '  describe(\'inner\', () =>',
      '  {',
      '    describe(\'deepest\', () => { it(\'a\', () => {}); });',
      '    it(\'b\', () => {});',
      '  });',
      '  it(\'last\', () => {});',
      '});',
      'it(\'outside\', () => {});',
      'describe(\'second\', () => { it(\'c\', () => {}); });',
    ].join('\n')), [
      '- outer',
      '  - first',
      '  - inner',
      '    - deepest',
      '      - a',
      '    - b',
      '  - last',
      '- outside',
      '- second',
      '  - c',
    ]);
  });

  it('keeps a describe whose callback is an expression, and one without tests', () =>
  {
    assert.deepEqual(listOf('describe(\'one\', () => it(\'a\', () => {}));\ndescribe(\'empty\', () => {});\nit(\'b\', () => {});\n'), [
      '- one',
      '  - a',
      '- empty',
      '- b',
    ]);
  });

  it('lists tests from setup callbacks and options as written, and does not read other calls as tests', () =>
  {
    assert.deepEqual(listOf([
      'describe(\'suite\', { timeout: 100 }, () =>',
      '{',
      '  beforeEach(() => { vi.resetAllMocks(); });',
      '  it(\'works\', async () => { await expect(regex.test(\'x\')).resolves.toBe(true); });',
      '  it(\'also\', () => { const obj = { it: 1, test: 2 }; list.it(\'no\'); });',
      '});',
    ].join('\n')), [
      '- suite',
      '  - works',
      '  - also',
    ]);
  });
});
