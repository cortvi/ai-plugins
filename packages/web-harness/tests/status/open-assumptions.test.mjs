import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { entryText } from '../helpers.mjs';
import { ASSUMPTIONS, generate, makeRepo, sectionOf, write } from './fixtures.mjs';


describe('Open assumptions', () =>
{
  const setup = () =>
  {
    const root = makeRepo();
    write(root, '.project/assumptions/20261113-grid.md', entryText({
      id: '20261113-grid',
      by: 'conductor',
      to: 'designer',
      date: '2026-11-13',
    }, '## Assumption\n\nBuilt a twelve column grid.\n\nIt rests on the Figma frames having twelve columns.'));
    write(root, '.project/assumptions/20261112-copy.md', entryText({
      id: '20261112-copy',
      by: 'dev@example.com',
      to: 'lead-developer',
    }, '## Assumption\n\n# Placeholder hero copy\n\nUntil the copywriter answers.'));
    write(root, '.project/assumptions/20261114-bare.md', entryText({ id: '20261114-bare' }));
    return root;
  };

  it('lists an assumption per bullet, sorted by id: its link, who made it and confirms it, and its whole text', () =>
  {
    const root = setup();

    assert.deepEqual(sectionOf(generate(root), ASSUMPTIONS).split('\n'), [
      '- [20261112-copy](assumptions/20261112-copy.md) · by dev@example.com · confirms: **lead-developer**\\',
      '  Placeholder hero copy Until the copywriter answers.',
      '- [20261113-grid](assumptions/20261113-grid.md) · by conductor · confirms: **designer**\\',
      '  Built a twelve column grid. It rests on the Figma frames having twelve columns.',
      '- [20261114-bare](assumptions/20261114-bare.md) · confirms: **unassigned**\\',
      '  no description',
    ]);
  });

  it('shows the whole body, its paragraphs joined, never cut short', () =>
  {
    const root = makeRepo();
    write(root, '.project/assumptions/20261115-long.md', entryText({ id: '20261115-long' }, `## Assumption\n\n${'word '.repeat(80)}END\n\nSecond paragraph.`));
    const line = sectionOf(generate(root), ASSUMPTIONS);
    assert.match(line, /^- \[20261115-long\]\(assumptions\/20261115-long\.md\) · confirms: \*\*unassigned\*\*\\\n {2}(word ){80}END Second paragraph\.$/);
  });

  it('shows only the text of its Assumption section: its Context stays in the record', () =>
  {
    const root = makeRepo();
    write(root, '.project/assumptions/20261118-hero.md', entryText({ id: '20261118-hero', by: 'conductor' }, [
      '## Assumption',
      '',
      '# Placeholder hero copy',
      '',
      'Built the hero with placeholder copy. It rests on the copywriter delivering later.',
      '',
      '## Context',
      '',
      'The brief names no copy deadline.',
      '',
      '### Checked',
      '',
      'The Figma frames hold lorem ipsum.',
    ].join('\n')));
    const status = generate(root);

    assert.equal(sectionOf(status, ASSUMPTIONS), '- [20261118-hero](assumptions/20261118-hero.md) · by conductor · confirms: **unassigned**\\\n  Placeholder hero copy Built the hero with placeholder copy. It rests on the copywriter delivering later.');
    assert.doesNotMatch(status, /Context|brief names|lorem/);
  });

  it('shows no line for the links of a record, in its text or its References', () =>
  {
    const root = makeRepo();
    write(root, '.project/assumptions/20261115-links.md', entryText({ id: '20261115-links' }, '## Assumption\n\nSee [index.vue](../../apps/web/app/pages/index.vue).\n\n## References\n\n- [index.vue](../../apps/web/app/pages/index.vue)'));
    assert.doesNotMatch(sectionOf(generate(root), ASSUMPTIONS), /📄|↪|References/);
  });

  it('lists the root assumptions and those with no packages first, then a subsection per package sorted by path, an assumption under each package it names', () =>
  {
    const root = makeRepo();
    const assume = (id, packages) => write(root, `.project/assumptions/${id}.md`, entryText({ id, packages }, `## Assumption\n\nText of ${id}.`));
    assume('20261101-ci', 'root');
    assume('20261102-schema', 'packages/sanity');
    assume('20261103-shared', 'packages/sanity apps/cms');
    assume('20261104-bare', undefined);

    assert.deepEqual(sectionOf(generate(root), ASSUMPTIONS).split('\n'), [
      '- [20261101-ci](assumptions/20261101-ci.md) · confirms: **unassigned**\\',
      '  Text of 20261101-ci.',
      '- [20261104-bare](assumptions/20261104-bare.md) · confirms: **unassigned**\\',
      '  Text of 20261104-bare.',
      '',
      '### 🧩 apps/cms',
      '',
      '- [20261103-shared](assumptions/20261103-shared.md) · confirms: **unassigned**\\',
      '  Text of 20261103-shared.',
      '',
      '### 🧩 packages/sanity',
      '',
      '- [20261102-schema](assumptions/20261102-schema.md) · confirms: **unassigned**\\',
      '  Text of 20261102-schema.',
      '- [20261103-shared](assumptions/20261103-shared.md) · confirms: **unassigned**\\',
      '  Text of 20261103-shared.',
    ]);
  });});
