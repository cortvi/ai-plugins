import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { listOf } from './fixtures.mjs';


describe('comments and strings', () =>
{
  it('does not read calls inside comments, strings, templates or regular expressions', () =>
  {
    assert.deepEqual(listOf([
      '// it(\'in a line comment\', () => {});',
      '/* describe(\'in a block comment\', () => {}); */',
      '/** it(\'in a doc comment\', () => {}); */',
      'const a = "it(\'in a string\', () => {})";',
      'const b = \'describe("in a string")\';',
      'const c = `test(\'in a template\')`;',
      'const d = `nested ${`it(\'in a nested template\')`}`;',
      'const e = /it\\(\'x\'\\)/.test(a);',
      'const f = /[\'"`]/g;',
      'const g = a / 2; const h = b / 3;',
      'it(\'real\', () => {});',
    ].join('\n')), ['- real']);
  });

  it('does not lose its place after a regular expression with a quote, or a division', () =>
  {
    assert.deepEqual(listOf([
      'const quote = /\'/;',
      'const half = total / 2;',
      'it(\'first\', () => {});',
      'const url = `${base}/x`;',
      'it(\'second\', () => {});',
    ].join('\n')), ['- first', '- second']);
  });

  it('does not read a call after a dot, or a name that only starts like one', () =>
  {
    assert.deepEqual(listOf('expect.it(\'no\');\nitem(\'no\');\ntesting(\'no\');\ndescribed(\'no\');\nit(\'yes\', () => {});\n'), ['- yes']);
  });
});
