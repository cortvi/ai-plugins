import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { entryText } from '../helpers.mjs';
import { WAITING, generate, makeRepo, sectionOf, write } from './fixtures.mjs';


describe('Waiting on humans', () =>
{
  const setup = () =>
  {
    const root = makeRepo();
    const folder = '.project/questions';
    write(root, `${folder}/20261112-late.md`, entryText({
      id: '20261112-late',
      to: 'developer',
      blocking: 'false',
      date: '2026-11-12',
    }, '## Question\n\nWhich icon set?'));
    write(root, `${folder}/20261112-form-consent.md`, entryText({
      'id': '20261112-form-consent',
      'to': 'lead-developer',
      'blocking': 'true',
      'ref': '20261112-form-provider  # an ADR',
      'date': '2026-11-12',
    }, '## Question\n\nWhich consent text?'));
    write(root, `${folder}/20261112-copy.md`, entryText({
      id: '20261112-copy',
      to: 'lead-developer',
      blocking: 'false',
    }, '## Question\n\nWho writes the copy?\n\nAnd the footer.'));
    write(root, `${folder}/20261111-grid.md`, entryText({
      id: '20261111-grid',
      to: 'developer',
      blocking: 'true',
    }, '## Question\n\nHow many columns?'));
    write(root, `${folder}/20261110-copywriter.md`, entryText({
      id: '20261110-copywriter',
      to: 'copywriter',
      blocking: 'false',
    }, '## Question\n\nIs the tone formal?'));
    return root;
  };

  it('groups the questions by recipient, sorted, blocking first and then by id', () =>
  {
    const waiting = sectionOf(generate(setup()), WAITING);
    assert.deepEqual(waiting.split('\n').filter((line) => line.startsWith('###')), ['### 👤 copywriter', '### 👤 developer', '### 👤 lead-developer']);
    assert.match(waiting, new RegExp([
      '### 👤 developer\\n\\n',
      '- 🚨 \\*\\*Blocking\\*\\* · \\[20261111-grid\\]\\(questions/20261111-grid\\.md\\)\\\\\\n',
      '  How many columns\\?\\n',
      '- \\[20261112-late\\]\\(questions/20261112-late\\.md\\)\\\\\\n',
      '  Which icon set\\?\\n\\n',
      '### 👤 lead-developer\\n\\n',
      '- 🚨 \\*\\*Blocking\\*\\* · \\[20261112-form-consent\\]\\(questions/20261112-form-consent\\.md\\)\\\\\\n',
      '  Which consent text\\?\\\\\\n',
      '  ↪ About `20261112-form-provider`\\n',
    ].join('')));
  });

  it('joins a question written over several lines into one line under its bullet, after a hard break', () =>
  {
    const waiting = sectionOf(generate(setup()), WAITING);
    assert.match(waiting, /^- \[20261112-copy\]\(questions\/20261112-copy\.md\)\\\n {2}Who writes the copy\? And the footer\.$/m);
  });

  it('shows only the text of its Question section: its Context and Options stay in the record', () =>
  {
    const root = makeRepo();
    write(root, '.project/questions/20261117-provider.md', entryText({ id: '20261117-provider', to: 'developer' }, [
      '## Question',
      '',
      'Which form provider?',
      '',
      '## Context',
      '',
      'The contact page needs a form.',
      '',
      '### Checked',
      '',
      'Nothing in the repo handles forms yet.',
      '',
      '## Options',
      '',
      '1. **Formspree**',
      '   - Confidence: 🟡 medium',
      '   - Risks:',
      '     - a paid plan past 50 submissions',
      '     - the form data leaves the site',
      '2. **A Nuxt server route**',
      '   - Confidence: 🔴 low',
      '   - Risks:',
      '     - spam handling is ours',
    ].join('\n')));
    const status = generate(root);

    assert.equal(sectionOf(status, WAITING).split('\n').slice(2).join('\n'), '- [20261117-provider](questions/20261117-provider.md)\\\n  Which form provider?');
    assert.doesNotMatch(status, /Context|Options|Formspree|Nuxt server route|Confidence|Risks|🟡|🔴|submissions|leaves the site|spam/);
  });

  it('ends a question with its ref on its own line, after the meta line and the text', () =>
  {
    const root = makeRepo();
    write(root, '.project/decisions/20261110-provider.md', entryText({ id: '20261110-provider', title: 'Provider' }));
    write(root, '.project/questions/20261112-q.md', entryText({
      id: '20261112-q',
      to: 'developer',
      blocking: 'true',
      ref: '20261110-provider',
    }, '## Question\n\nWhich one?\n\nAnd why?'));

    assert.deepEqual(sectionOf(generate(root), WAITING).split('\n').slice(2), [
      '- 🚨 **Blocking** · [20261112-q](questions/20261112-q.md)\\',
      '  Which one? And why?\\',
      '  ↪ About decision [20261110-provider](decisions/20261110-provider.md)',
    ]);
  });

  it('names what a ref points to: a decision, an assumption, a question or a file', () =>
  {
    const root = makeRepo();
    write(root, '.project/decisions/20261110-provider.md', entryText({ id: '20261110-provider', title: 'Provider' }));
    write(root, '.project/assumptions/20261111-copy.md', entryText({ id: '20261111-copy' }, '## Assumption\n\nPlaceholder.'));
    write(root, '.project/questions/20261112-first.md', entryText({ id: '20261112-first', ref: '20261110-provider' }, '## Question\n\nA?'));
    write(root, '.project/questions/20261112-second.md', entryText({ id: '20261112-second', ref: '20261111-copy' }, '## Question\n\nB?'));
    write(root, '.project/questions/20261112-third.md', entryText({ id: '20261112-third', ref: '20261112-first' }, '## Question\n\nC?'));
    write(root, 'apps/web/my page (1).vue', '');
    write(root, '.project/questions/20261112-fourth.md', entryText({ id: '20261112-fourth', ref: 'apps/web/my page (1).vue' }, '## Question\n\nD?'));
    write(root, '.project/questions/20261112-fifth.md', entryText({ id: '20261112-fifth', ref: '.project/decisions/20261110-provider.md' }, '## Question\n\nE?'));
    const waiting = sectionOf(generate(root), WAITING);

    assert.match(waiting, /\n {2}A\?\\\n {2}↪ About decision \[20261110-provider\]\(decisions\/20261110-provider\.md\)\n/);
    assert.match(waiting, /\n {2}B\?\\\n {2}↪ About assumption \[20261111-copy\]\(assumptions\/20261111-copy\.md\)\n/);
    assert.match(waiting, /\n {2}C\?\\\n {2}↪ About question \[20261112-first\]\(questions\/20261112-first\.md\)(\n|$)/);
    assert.match(waiting, /\n {2}D\?\\\n {2}↪ About file \[apps\/web\/my page \(1\)\.vue\]\(\.\.\/apps\/web\/my%20page%20%281%29\.vue\)\n/);
    assert.match(waiting, /\n {2}E\?\\\n {2}↪ About file \[\.project\/decisions\/20261110-provider\.md\]\(decisions\/20261110-provider\.md\)(\n|$)/);
  });

  it('shows a ref that is neither a record nor an existing path as code', () =>
  {
    const waiting = sectionOf(generate(setup()), WAITING);
    assert.match(waiting, /\n {2}↪ About `20261112-form-provider`\n/);
    assert.doesNotMatch(waiting, /\[20261112-form-provider\]/);
  });

  it('leaves out the ref line when a question has no ref', () =>
  {
    const developer = sectionOf(generate(setup()), WAITING).match(/### 👤 developer\n[\s\S]*?(?=\n### |$)/)[0];
    assert.match(developer, /How many columns/);
    assert.doesNotMatch(developer, /↪/);
  });

  it('files a question with no recipient under unassigned and falls back to the file name for the id', () =>
  {
    const root = makeRepo();
    write(root, '.project/questions/20261113-orphan.md', '## Question\n\nJust text, no frontmatter.\n');
    assert.match(sectionOf(generate(root), WAITING), /^### 👤 unassigned\n\n- \[20261113-orphan\]\(questions\/20261113-orphan\.md\)\\\n {2}Just text, no frontmatter\.$/);
  });

  it('says so when a question has no Question section, whatever comes before its first section', () =>
  {
    const root = makeRepo();
    write(root, '.project/questions/20261113-bare.md', entryText({ id: '20261113-bare', to: 'developer' }, 'Stray text.\n\n## Context\n\nSome context.'));
    assert.match(sectionOf(generate(root), WAITING), /\n {2}no question text$/);
  });

  it('reads files with Windows line endings', () =>
  {
    const root = makeRepo();
    write(root, '.project/questions/20261114-crlf.md', entryText({
      id: '20261114-crlf',
      to: 'developer',
      blocking: 'true',
    }, '## Question\n\nDoes it work?').replace(/\n/g, '\r\n'));
    const waiting = sectionOf(generate(root), WAITING);
    assert.match(waiting, /^### 👤 developer\n\n- 🚨 \*\*Blocking\*\* · \[20261114-crlf\]\(questions\/20261114-crlf\.md\)\\\n {2}Does it work\?$/);
    assert.doesNotMatch(waiting, /\r/);
  });

  it('groups the questions of a recipient by package: the root ones first, then a subsection per package sorted by path, each blocking first and then by id', () =>
  {
    const root = makeRepo();
    const ask = (id, to, blocking, packages) => write(root, `.project/questions/${id}.md`, entryText({ id, to, blocking, packages }, `## Question\n\nText of ${id}.`));
    ask('20261101-hosting', 'developer', 'false', 'root');
    ask('20261102-schema', 'developer', 'false', 'packages/sanity');
    ask('20261103-shared', 'developer', 'true', 'packages/sanity apps/cms');
    ask('20261104-layout', 'developer', 'false', 'apps/cms');
    ask('20261105-copy', 'designer', 'false', 'apps/cms');
    ask('20261106-bare', 'designer', 'false', undefined);

    assert.deepEqual(sectionOf(generate(root), WAITING).split('\n'), [
      '### 👤 designer',
      '',
      '- [20261106-bare](questions/20261106-bare.md)\\',
      '  Text of 20261106-bare.',
      '',
      '#### 🧩 apps/cms',
      '',
      '- [20261105-copy](questions/20261105-copy.md)\\',
      '  Text of 20261105-copy.',
      '',
      '### 👤 developer',
      '',
      '- [20261101-hosting](questions/20261101-hosting.md)\\',
      '  Text of 20261101-hosting.',
      '',
      '#### 🧩 apps/cms',
      '',
      '- 🚨 **Blocking** · [20261103-shared](questions/20261103-shared.md)\\',
      '  Text of 20261103-shared.',
      '- [20261104-layout](questions/20261104-layout.md)\\',
      '  Text of 20261104-layout.',
      '',
      '#### 🧩 packages/sanity',
      '',
      '- 🚨 **Blocking** · [20261103-shared](questions/20261103-shared.md)\\',
      '  Text of 20261103-shared.',
      '- [20261102-schema](questions/20261102-schema.md)\\',
      '  Text of 20261102-schema.',
    ]);
  });});
