import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { entryText } from '../helpers.mjs';
import { ASSUMPTIONS, DECISIONS, OUT_OF_HARNESS, WAITING, commit, generate, makeRepo, sectionOf, write } from './fixtures.mjs';


describe('Markdown in the text of the records', () =>
{
  // Every text is written over the same question in this repo, a new one each time costing more than the check:
  let repo = null;

  // The text of the Question section of one question, as the Waiting on humans section shows it under its bullet:
  const questionLine = (text) =>
  {
    const root = repo ??= makeRepo();
    write(root, '.project/questions/20261201-q.md', entryText({ id: '20261201-q', to: 'developer' }, `## Question\n\n${text}`));
    return sectionOf(generate(root), WAITING).split('\n').at(-1);
  };

  it('escapes line breaks, bold, italics, links, headings and strikethrough that the author did not mean', () =>
  {
    assert.equal(questionLine('Does `<br />` break? Not <br /> or **this** or _this_.'), '  Does `<br />` break? Not &lt;br /&gt; or \\*\\*this\\*\\* or \\_this\\_.');
    assert.equal(questionLine('See [the docs](https://example.com) #12 and ~/utils and ~~gone~~ and a\\b'), '  See \\[the docs\\](https://example.com) \\#12 and \\~/utils and \\~\\~gone\\~\\~ and a\\\\b');
  });

  it('writes < and > as entities, and escapes an entity the author typed so it shows as typed', () =>
  {
    assert.equal(questionLine('a < b > c'), '  a &lt; b &gt; c');
    assert.equal(questionLine('Typed &lt;br&gt; and &lt;'), '  Typed &amp;lt;br&amp;gt; and &amp;lt;');
  });

  it('escapes an entity only where it would be one', () =>
  {
    assert.equal(questionLine('R&D and &amp; and &#8212;'), '  R&D and &amp;amp; and &amp;\\#8212;');
  });

  it('keeps what is inside a backtick code span, double backticks included, and a lone backtick as written', () =>
  {
    assert.equal(questionLine('Is `a_b <c> *d*` fine, and ``x`<y>`z``, and a ` lone one <e>?'), '  Is `a_b <c> *d*` fine, and ``x`<y>`z``, and a ` lone one &lt;e&gt;?');
  });

  it('escapes what would start a list item, a quote or a heading at the start of the line', () =>
  {
    assert.equal(questionLine('1. First step'), '  1\\. First step');
    assert.equal(questionLine('2) Second step'), '  2\\) Second step');
    assert.equal(questionLine('- not a list'), '  \\- not a list');
    assert.equal(questionLine('+ not a list'), '  \\+ not a list');
    assert.equal(questionLine('> not a quote'), '  &gt; not a quote');
    assert.equal(questionLine('#1 is not a heading'), '  \\#1 is not a heading');
    assert.equal(questionLine('# A heading of the record\n\nIts text.'), '  A heading of the record Its text.');
    assert.equal(questionLine('In 2026. Not a list'), '  In 2026. Not a list');
  });

  it('ends every line of an item but the last with a hard break, after the escaped backslash of a text that ends in one', () =>
  {
    const root = makeRepo();
    write(root, 'a.vue', '');
    write(root, '.project/questions/20261201-q.md', entryText({ id: '20261201-q', to: 'developer' }, '## Question\n\nEnds with a backslash \\'));
    write(root, '.project/assumptions/20261201-a.md', entryText({ id: '20261201-a', files: 'a.vue' }, '## Assumption\n\nEnds with a backslash \\'));
    const status = generate(root);

    assert.equal(sectionOf(status, WAITING).split('\n').slice(2).join('\n'), '- [20261201-q](questions/20261201-q.md)\\\n  Ends with a backslash \\\\');
    assert.equal(sectionOf(status, ASSUMPTIONS), '- [20261201-a](assumptions/20261201-a.md) · confirms: **unassigned**\\\n  Ends with a backslash \\\\\\\n  📄 [a.vue](../a.vue)');
  });

  it('escapes the id, the recipient, who made an assumption, a decision title and a commit subject', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', JSON.stringify({ roles: [{ roleType: 'copy_writer', identifier: 'jane_doe@example.com' }] }));
    commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    write(root, '.project/questions/20261201-q_one.md', entryText({ id: '20261201-q_one', to: 'copy_writer' }, '## Question\n\nText.'));
    write(root, '.project/assumptions/20261201-a.md', entryText({ id: '20261201-a', by: 'jane_doe@example.com', to: 'copy_writer' }, '## Assumption\n\n**Bold** summary.'));
    write(root, '.project/decisions/20261201-d.md', entryText({ id: '20261201-d', title: '1. Use **Formspree** <now>' }));
    write(root, 'src/own.js', 'a');
    commit(root, ['feat: add *stars* and <tags>']);
    const status = generate(root);

    assert.match(sectionOf(status, WAITING), /^### 👤 copy\\_writer \(jane\\_doe@example\.com\)\n\n- \[20261201-q\\_one\]\(questions\/20261201-q_one\.md\)\\\n {2}Text\.$/);
    assert.match(sectionOf(status, ASSUMPTIONS), /^- \[20261201-a\]\(assumptions\/20261201-a\.md\) · by jane\\_doe@example\.com · confirms: \*\*copy\\_writer \(jane\\_doe@example\.com\)\*\*\\\n {2}\\\*\\\*Bold\\\*\\\* summary\.$/);
    assert.equal(sectionOf(status, DECISIONS), '- [20261201-d](decisions/20261201-d.md) · 1\\. Use \\*\\*Formspree\\*\\* &lt;now&gt;');
    assert.match(sectionOf(status, OUT_OF_HARNESS), /^- `[0-9a-f]{7}` feat: add \\\*stars\\\* and &lt;tags&gt; \(dev@example\.com\)$/);
  });
});
