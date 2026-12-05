import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MISSING_COMMENT, coverageOf } from './fixtures.mjs';


describe('the reason', () =>
{
  it('is the /** */ comment at the top of the file, without its stars', () =>
  {
    const text = coverageOf('/**\n * Opening hours drive the badge.\n *\n * Left out: DST.\n */\nimport { it } from \'vitest\';\nit(\'x\', () => {});\n');

    assert.match(text, /\n> Opening hours drive the badge\.\n>\n> Left out: DST\.\n\n- x\n/);
  });

  it('can be a one-line comment, quoted as written', () =>
  {
    assert.match(coverageOf('/** Reason: the badge. */\nit(\'x\', () => {});\n'), /\n> Reason: the badge\.\n\n- x\n/);
  });

  it('bolds the Why: and Left out on purpose: labels at the start of a paragraph, and only those', () =>
  {
    const text = coverageOf([
      '/**',
      ' * Why: the badge shows the opening hours.',
      ' * It reads the hours twice a day.',
      ' *',
      ' * Left out on purpose: DST, which `isOpen` ignores.',
      ' *',
      ' * why: lowercase is not a label. Why: nor in the middle.',
      ' *',
      ' * Left out: not a label either.',
      ' */',
      'it(\'x\', () => {});',
    ].join('\n'));

    assert.match(text, /\n> \*\*Why:\*\* the badge shows the opening hours\.\n> It reads the hours twice a day\.\n>\n> \*\*Left out on purpose:\*\* DST, which `isOpen` ignores\.\n>\n> why: lowercase is not a label\. Why: nor in the middle\.\n>\n> Left out: not a label either\.\n\n- x\n/);
  });

  it('keeps the Markdown of the comment, but writes raw angle brackets outside code spans as entities', () =>
  {
    const text = coverageOf('/**\n * Why: `<br />` stays, <br /> and a > b do not, **bold** and _this_ stay.\n *\n * - a list\n * - of two\n */\nit(\'x\', () => {});\n');

    assert.match(text, /\n> \*\*Why:\*\* `<br \/>` stays, &lt;br \/&gt; and a &gt; b do not, \*\*bold\*\* and _this_ stay\.\n>\n> - a list\n> - of two\n\n- x\n/);
  });

  it('escapes an entity typed in the comment, so it shows as typed', () =>
  {
    const text = coverageOf('/**\n * Why: &lt;br&gt; is typed, R&D and a & b are not entities.\n */\nit(\'x\', () => {});\n');

    assert.match(text, /\n> \*\*Why:\*\* &amp;lt;br&amp;gt; is typed, R&D and a & b are not entities\.\n/);
  });

  it('may follow a line comment and a pragma', () =>
  {
    const text = coverageOf('// @vitest-environment nuxt\n/** @vitest-environment nuxt */\n/**\n * The real reason.\n */\nit(\'x\', () => {});\n');

    assert.match(text, /\n> The real reason\.\n/);
  });

  it('is reported missing when there is no comment, a plain /* */ one, or one that is not at the top', () =>
  {
    for (const source of [
      'it(\'x\', () => {});\n',
      '/* Not a doc comment. */\nit(\'x\', () => {});\n',
      'import { it } from \'vitest\';\n/** After the imports. */\nit(\'x\', () => {});\n',
      '/** @vitest-environment nuxt */\nit(\'x\', () => {});\n',
    ])
    {
      assert.ok(coverageOf(source).includes(`⚠️ ${MISSING_COMMENT}`), source);
    }
  });
});
