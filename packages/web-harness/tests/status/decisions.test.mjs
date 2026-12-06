import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { entryText } from '../helpers.mjs';
import { DECISIONS, generate, makeRepo, sectionOf, write } from './fixtures.mjs';


describe('Decisions', () =>
{
  it('lists one line per ADR with its linked id and its title, sorted by id', () =>
  {
    const root = makeRepo();
    write(root, '.project/decisions/20261112-form-provider.md', entryText({
      'id': '20261112-form-provider  # YYYYMMDD-slug',
      'title': '"Form provider: Formspree"',
      'by': '"client: marketing lead"',
      'proposed-by': 'conductor',
      'basis': 'stakeholder',
      'basis-ref': 'https://example.com/thread',
      'reversible': 'false',
      'date': '2026-11-12',
    }, '## Context\n\nA form needs a provider.'));
    write(root, '.project/decisions/20261101-grid.md', entryText({
      id: '20261101-grid',
      title: 'Twelve column grid',
    }, '## Context'));
    write(root, '.project/decisions/20261120-no-title.md', entryText({}, '## Context'));

    assert.deepEqual(sectionOf(generate(root), DECISIONS).split('\n'), [
      '- [20261101-grid](decisions/20261101-grid.md) · Twelve column grid',
      '- [20261112-form-provider](decisions/20261112-form-provider.md) · Form provider: Formspree',
      '- [20261120-no-title](decisions/20261120-no-title.md) · 20261120-no-title',
    ]);
  });
});
