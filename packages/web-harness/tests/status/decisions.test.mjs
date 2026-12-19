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

  it('lists the root decisions and those with no packages first, then a subsection per package sorted by path, a decision under each package it names', () =>
  {
    const root = makeRepo();
    const decide = (id, packages) => write(root, `.project/decisions/${id}.md`, entryText({ id, title: id.slice(9), packages }, '## Context'));
    decide('20261101-hosting', 'root');
    decide('20261102-schema', 'packages/sanity');
    decide('20261103-shared', 'packages/sanity apps/cms');
    decide('20261104-bare', undefined);
    decide('20261105-layout', 'apps/cms');

    assert.deepEqual(sectionOf(generate(root), DECISIONS).split('\n'), [
      '- [20261101-hosting](decisions/20261101-hosting.md) · hosting',
      '- [20261104-bare](decisions/20261104-bare.md) · bare',
      '',
      '### 🧩 apps/cms',
      '',
      '- [20261103-shared](decisions/20261103-shared.md) · shared',
      '- [20261105-layout](decisions/20261105-layout.md) · layout',
      '',
      '### 🧩 packages/sanity',
      '',
      '- [20261102-schema](decisions/20261102-schema.md) · schema',
      '- [20261103-shared](decisions/20261103-shared.md) · shared',
    ]);
  });

  it('starts with the first package when no decision is of the root, and escapes the path of a package like any text', () =>
  {
    const root = makeRepo();
    write(root, '.project/decisions/20261101-grid.md', entryText({ id: '20261101-grid', title: 'Grid', packages: 'apps/_site' }, '## Context'));

    assert.deepEqual(sectionOf(generate(root), DECISIONS).split('\n'), ['### 🧩 apps/\\_site', '', '- [20261101-grid](decisions/20261101-grid.md) · Grid']);
  });});
