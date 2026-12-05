import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { makeRepo, writeFile } from '../helpers.mjs';
import { generate, listOf } from './fixtures.mjs';


describe('Markdown in the titles', () =>
{
  it('escapes a raw tag, bold, a link and a heading mark, and keeps a backtick span as written', () =>
  {
    assert.deepEqual(listOf([
      'describe(\'toHTML\', () =>',
      '{',
      '  it(\'turns line breaks into <br />\', () => {});',
      '  it(\'shows **x** and _y_ and [z](u) and #1\', () => {});',
      '  it(\'covers `startCase` and `<br />` and `a_b`\', () => {});',
      '  it(\'a lone ` is literal, <b> is not\', () => {});',
      '  it(\'maps ~/utils to R&D and &amp; and typed &lt;\', () => {});',
      '});',
    ].join('\n')), [
      '- toHTML',
      '  - turns line breaks into &lt;br /&gt;',
      '  - shows \\*\\*x\\*\\* and \\_y\\_ and \\[z\\](u) and \\#1',
      '  - covers `startCase` and `<br />` and `a_b`',
      '  - a lone ` is literal, &lt;b&gt; is not',
      '  - maps \\~/utils to R&D and &amp;amp; and typed &amp;lt;',
    ]);
  });

  it('escapes a title that would start a list item, and the folder, file and gap titles too', () =>
  {
    const root = makeRepo();
    writeFile(join(root, 'tests', '__snapshots__', 'a_b.test.ts'), [
      'it(\'1. first\', () => {});',
      'it(\'- dash\', () => {});',
      'it(\'+ plus\', () => {});',
      'it(\'2) paren\', () => {});',
      'it.todo(\'<todo> **bold**\');',
      'it(\'in 2026. not a list\', () => {});',
    ].join('\n'));
    const text = generate(root);

    assert.match(text, /\n### 🧪 \[tests\/\\_\\_snapshots\\_\\_\/a\\_b\.test\.ts\]\(\.\.\/tests\/__snapshots__\/a_b\.test\.ts\)\n\n- 📝 \*\*todo\*\* · &lt;todo&gt; \\\*\\\*bold\\\*\\\*\n/);
    assert.match(text, /\n## 📁 tests\/\\_\\_snapshots\\_\\_\n/);
    assert.match(text, /\n- 1\\\. first\n- \\- dash\n- \\\+ plus\n- 2\\\) paren\n- 📝 \*\*todo\*\* · &lt;todo&gt; \\\*\\\*bold\\\*\\\*\n- in 2026\. not a list\n/);
  });

  it('encodes a link target and keeps the folders of a path as they are', () =>
  {
    const root = makeRepo();
    writeFile(join(root, 'app', '(group)', 'my page.test.ts'), 'it(\'x\', () => {});\n');

    assert.match(generate(root), /\n### 🧪 \[my page\.test\.ts\]\(\.\.\/app\/%28group%29\/my%20page\.test\.ts\)\n/);
  });
});
