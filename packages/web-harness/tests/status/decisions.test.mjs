import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DECISIONS, generate, makeRepo, sectionOf } from './fixtures.mjs';
import { writeRecord } from './records.mjs';


describe('Decisions', () =>
{
  it('lists one line per ADR with its linked id and its title, sorted by id', () =>
  {
    const root = makeRepo();
    writeRecord(root, 'decision', {
      'id': '20261112-form-provider  # YYYYMMDD-slug',
      'title': '"Form provider: Formspree"',
      'by': '"client: marketing lead"',
      'proposed-by': 'conductor',
      'basis': 'stakeholder',
      'basis-ref': 'https://example.com/thread',
      'reversible': 'false',
      'date': '2026-11-12',
    }, '## Context\n\nA form needs a provider.', '20261112-form-provider');
    writeRecord(root, 'decision', {
      id: '20261101-grid',
      title: 'Twelve column grid',
    }, '## Context');
    writeRecord(root, 'decision', {}, '## Context', '20261120-no-title');

    assert.deepEqual(sectionOf(generate(root), DECISIONS).split('\n'), [
      '- [20261101-grid](decisions/20261101-grid.md)\\',
      '  Twelve column grid',
      '- [20261112-form-provider](decisions/20261112-form-provider.md)\\',
      '  Form provider: Formspree',
      '- [20261120-no-title](decisions/20261120-no-title.md)\\',
      '  20261120-no-title',
    ]);
  });

  it('shows the packages a decision names on its title line, in the order it lists them, and nothing for root decisions or those with no packages', () =>
  {
    const root = makeRepo();
    const decide = (id, packages) => writeRecord(root, 'decision', { id, title: id.slice(9), packages }, '## Context');
    decide('20261101-hosting', 'root');
    decide('20261102-bare', undefined);
    decide('20261103-layout', 'apps/cms');
    decide('20261104-shared', 'packages/sanity apps/cms');
    decide('20261105-grid', 'apps/_site');

    assert.deepEqual(sectionOf(generate(root), DECISIONS).split('\n'), [
      '- [20261101-hosting](decisions/20261101-hosting.md)\\',
      '  hosting',
      '- [20261102-bare](decisions/20261102-bare.md)\\',
      '  bare',
      '- [20261103-layout](decisions/20261103-layout.md) · 🔍 `apps/cms`\\',
      '  layout',
      '- [20261104-shared](decisions/20261104-shared.md) · 🔍 `packages/sanity` `apps/cms`\\',
      '  shared',
      '- [20261105-grid](decisions/20261105-grid.md) · 🔍 `apps/_site`\\',
      '  grid',
    ]);
  });
});
