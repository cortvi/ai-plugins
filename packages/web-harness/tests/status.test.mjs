import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';


const SCRIPT_PATH = fileURLToPath(new URL('../plugin/skills/init-harness/files/.project/scripts/status.mjs', import.meta.url));
const TEMP_DIRS = [];
const WAITING = '⏳ Waiting on humans';
const ASSUMPTIONS = '🤔 Open assumptions';
const DECISIONS = '📌 Decisions';
const OUT_OF_HARNESS = '🔀 Out-of-harness changes';
const CHECKS = '🩺 Checks';
const PACKAGE_LINK = '[`package.json`](../package.json)';
const FULL_PACKAGE = JSON.stringify({
  scripts: {
    'lint': 'eslint .',
    'lint:fix': 'eslint . --fix',
    'typecheck': 'tsc --noEmit',
    'test': 'vitest run',
    'test:e2e': 'playwright test',
  },
});


after(() =>
{
  for (const dir of TEMP_DIRS) rmSync(dir, { recursive: true, force: true });
});


// Helpers:

const makeTempDir = () =>
{
  const dir = mkdtempSync(join(tmpdir(), 'status-test-'));
  TEMP_DIRS.push(dir);
  return dir;
};

const git = (root, ...args) => execFileSync('git', args, {
  cwd: root,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
});

const makeRepo = () =>
{
  const root = makeTempDir();
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'config', 'user.email', 'dev@example.com');
  git(root, 'config', 'user.name', 'Dev');
  git(root, 'config', 'commit.gpgsign', 'false');
  git(root, 'config', 'core.autocrlf', 'false');
  mkdirSync(join(root, '.project'));
  return root;
};

const write = (root, path, content) =>
{
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
};

// Each paragraph is a -m: the last one is the trailer block when it is `Key: value` lines:
const commit = (root, paragraphs, author = 'dev@example.com', name = 'Dev') =>
{
  git(root, 'add', '-A');
  git(root, '-c', `user.email=${author}`, '-c', `user.name=${name}`, 'commit', '-q', '--allow-empty', ...paragraphs.flatMap((text) => ['-m', text]));
  return git(root, 'rev-parse', 'HEAD').trim();
};

const runStatus = (cwd) => spawnSync(process.execPath, [SCRIPT_PATH], {
  cwd,
  encoding: 'utf8',
});

const generate = (root) =>
{
  const result = runStatus(root);
  assert.equal(result.status, 0, result.stderr);
  return readFileSync(join(root, '.project/status.md'), 'utf8');
};

// The text of one `## ` section, without its heading:
const sectionOf = (status, title) =>
{
  const start = status.indexOf(`## ${title}\n`);
  assert.notEqual(start, -1, `no "${title}" section`);
  const rest = status.slice(start + `## ${title}\n`.length);
  const end = rest.search(/^## /m);
  return (end === -1 ? rest : rest.slice(0, end)).trim();
};

// A Markdown file with flat frontmatter:
const entryText = (fields, body = '') => [
  '---',
  ...Object.entries(fields).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}: ${value}`),
  '---',
  '',
  body,
  '',
].join('\n');

// One record of each kind that passes the Checks, as its folder, its fields and its body (a test changes what it checks).
// The file of each is `<folder>/<id>.md`:
const RECORDS = {
  decision: {
    folder: 'decisions',
    fields: {
      'id': '20261104-font',
      'title': 'Self-hosted font',
      'by': 'dev@example.com',
      'proposed-by': 'conductor',
      'basis': 'reasoning',
      'reversible': 'true',
      'date': '2026-11-04',
    },
    body: [
      '## Context',
      '',
      'The font loads from a third party.',
      '',
      '## Decision',
      '',
      'The font is self-hosted.',
      '',
      '## Alternatives',
      '',
      '- Keep the third party: one less file to maintain.',
      '',
      '## Consequences',
      '',
      'The font files live in the repo.',
    ].join('\n'),
  },
  question: {
    folder: 'questions',
    fields: {
      id: '20261112-icons',
      to: 'developer',
      blocking: 'false',
      date: '2026-11-12',
    },
    body: [
      'Is the tone formal?',
      '',
      '## Context',
      '',
      'The design names none.',
      '',
      '## Options',
      '',
      '1. **Formal**',
      '   - Confidence: 🟢 high',
      '   - Risks:',
      '     - cold for a consumer brand',
      '2. **Casual**',
      '   - Confidence: 🟡 medium',
      '   - Risks:',
      '     - the client may find it too loose',
      '     - hard to keep across authors',
    ].join('\n'),
  },
  assumption: {
    folder: 'assumptions',
    fields: {
      id: '20261113-hero',
      by: 'conductor',
      to: 'lead-developer',
      files: 'apps/web/app/pages/index.vue',
      date: '2026-11-13',
    },
    body: [
      'Placeholder hero copy.',
      '',
      '## Context',
      '',
      'The copywriter has not answered.',
    ].join('\n'),
  },
};


describe('running outside a project', () =>
{
  it('fails outside a git repository', () =>
  {
    const result = runStatus(makeTempDir());
    assert.equal(result.status, 1);
    assert.match(result.stderr, /not inside a git repository/);
  });

  it('fails in a git repository without .project/', () =>
  {
    const root = makeTempDir();
    git(root, 'init', '-q');
    const result = runStatus(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /no \.project\/ folder/);
  });

  it('fails from a folder below the git root', () =>
  {
    const root = makeRepo();
    mkdirSync(join(root, 'apps'));
    const result = runStatus(join(root, 'apps'));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /not at the git root/);
  });
});


describe('an empty project', () =>
{
  it('says so in one line per section, with no folders at all', () =>
  {
    const status = generate(makeRepo());
    assert.equal(sectionOf(status, WAITING), 'No open questions.');
    assert.equal(sectionOf(status, ASSUMPTIONS), 'No open assumptions.');
    assert.equal(sectionOf(status, DECISIONS), 'No decisions recorded.');
    assert.match(sectionOf(status, OUT_OF_HARNESS), /^No commit has added \[`\.project\/config\.json`\]\(config\.json\) yet/);
    assert.match(sectionOf(status, CHECKS), /^- ⚠️ No package\.json/);
  });

  it('says the same with empty folders, ignoring files that are not Markdown and the README of each', () =>
  {
    const root = makeRepo();
    for (const folder of ['decisions', 'questions', 'assumptions'])
    {
      write(root, `.project/${folder}/.gitkeep`, '');
      write(root, `.project/${folder}/README.md`, '# What goes here\n');
    }

    const status = generate(root);
    assert.equal(sectionOf(status, WAITING), 'No open questions.');
    assert.equal(sectionOf(status, ASSUMPTIONS), 'No open assumptions.');
    assert.equal(sectionOf(status, DECISIONS), 'No decisions recorded.');
  });

  it('has the sections in order and no section about plans, specs or blocked decisions', () =>
  {
    const titles = [...generate(makeRepo()).matchAll(/^## (.+)$/gm)].map((match) => match[1]);
    assert.deepEqual(titles, [WAITING, ASSUMPTIONS, DECISIONS, OUT_OF_HARNESS, CHECKS]);
  });
});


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
    }, 'Which icon set?'));
    write(root, `${folder}/20261112-form-consent.md`, entryText({
      'id': '20261112-form-consent',
      'to': 'lead-developer',
      'blocking': 'true',
      'ref': '20261112-form-provider  # an ADR',
      'date': '2026-11-12',
    }, 'Which consent text?'));
    write(root, `${folder}/20261112-copy.md`, entryText({
      id: '20261112-copy',
      to: 'lead-developer',
      blocking: 'false',
    }, 'Who writes the copy?\n\nAnd the footer.'));
    write(root, `${folder}/20261111-grid.md`, entryText({
      id: '20261111-grid',
      to: 'developer',
      blocking: 'true',
    }, 'How many columns?'));
    write(root, `${folder}/20261110-copywriter.md`, entryText({
      id: '20261110-copywriter',
      to: 'copywriter',
      blocking: 'false',
    }, 'Is the tone formal?'));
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

  it('shows only the text before its sections: its Context and Options stay in the record', () =>
  {
    const root = makeRepo();
    write(root, '.project/questions/20261117-provider.md', entryText({ id: '20261117-provider', to: 'developer' }, [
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
    }, 'Which one?\n\nAnd why?'));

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
    write(root, '.project/assumptions/20261111-copy.md', entryText({ id: '20261111-copy' }, 'Placeholder.'));
    write(root, '.project/questions/20261112-first.md', entryText({ id: '20261112-first', ref: '20261110-provider' }, 'A?'));
    write(root, '.project/questions/20261112-second.md', entryText({ id: '20261112-second', ref: '20261111-copy' }, 'B?'));
    write(root, '.project/questions/20261112-third.md', entryText({ id: '20261112-third', ref: '20261112-first' }, 'C?'));
    write(root, 'apps/web/my page (1).vue', '');
    write(root, '.project/questions/20261112-fourth.md', entryText({ id: '20261112-fourth', ref: 'apps/web/my page (1).vue' }, 'D?'));
    write(root, '.project/questions/20261112-fifth.md', entryText({ id: '20261112-fifth', ref: '.project/decisions/20261110-provider.md' }, 'E?'));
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
    write(root, '.project/questions/20261113-orphan.md', 'Just text, no frontmatter.\n');
    assert.match(sectionOf(generate(root), WAITING), /^### 👤 unassigned\n\n- \[20261113-orphan\]\(questions\/20261113-orphan\.md\)\\\n {2}Just text, no frontmatter\.$/);
  });

  it('reads files with Windows line endings', () =>
  {
    const root = makeRepo();
    write(root, '.project/questions/20261114-crlf.md', entryText({
      id: '20261114-crlf',
      to: 'developer',
      blocking: 'true',
    }, 'Does it work?').replace(/\n/g, '\r\n'));
    const waiting = sectionOf(generate(root), WAITING);
    assert.match(waiting, /^### 👤 developer\n\n- 🚨 \*\*Blocking\*\* · \[20261114-crlf\]\(questions\/20261114-crlf\.md\)\\\n {2}Does it work\?$/);
    assert.doesNotMatch(waiting, /\r/);
  });
});


describe('Open assumptions', () =>
{
  const setup = () =>
  {
    const root = makeRepo();
    write(root, '.project/assumptions/20261113-grid.md', entryText({
      id: '20261113-grid',
      by: 'conductor',
      to: 'designer',
      files: 'apps/web/app/assets/scss/_grid.scss apps/web/app/components/layout/grid.vue',
      date: '2026-11-13',
    }, 'Built a twelve column grid.\n\nIt rests on the Figma frames having twelve columns.'));
    write(root, '.project/assumptions/20261112-copy.md', entryText({
      id: '20261112-copy',
      by: 'dev@example.com',
      to: 'lead-developer',
      files: 'apps/web/app/pages/index.vue',
    }, '# Placeholder hero copy\n\nUntil the copywriter answers.'));
    write(root, '.project/assumptions/20261114-bare.md', entryText({ id: '20261114-bare' }));
    return root;
  };

  it('lists an assumption per bullet, sorted by id: its link, who made it and confirms it, its whole text and its files', () =>
  {
    const root = setup();
    write(root, 'apps/web/app/pages/index.vue', '');
    write(root, 'apps/web/app/assets/scss/_grid.scss', '');
    write(root, 'apps/web/app/components/layout/grid.vue', '');

    assert.deepEqual(sectionOf(generate(root), ASSUMPTIONS).split('\n'), [
      '- [20261112-copy](assumptions/20261112-copy.md) · by dev@example.com · confirms: **lead-developer**\\',
      '  Placeholder hero copy Until the copywriter answers.\\',
      '  📄 [index.vue](../apps/web/app/pages/index.vue)',
      '- [20261113-grid](assumptions/20261113-grid.md) · by conductor · confirms: **designer**\\',
      '  Built a twelve column grid. It rests on the Figma frames having twelve columns.\\',
      '  📄 [\\_grid.scss](../apps/web/app/assets/scss/_grid.scss) · 📄 [grid.vue](../apps/web/app/components/layout/grid.vue)',
      '- [20261114-bare](assumptions/20261114-bare.md) · confirms: **unassigned**\\',
      '  no description',
    ]);
  });

  it('shows a file that does not exist as code with a warning, and encodes a link target', () =>
  {
    const root = makeRepo();
    write(root, 'apps/web/(app)/page.vue', '');
    write(root, '.project/assumptions/20261116-files.md', entryText({
      id: '20261116-files',
      files: 'apps/web/(app)/page.vue apps/web/gone.vue',
    }, 'Files.'));

    assert.equal(sectionOf(generate(root), ASSUMPTIONS).split('\n')[2],'  📄 [page.vue](../apps/web/%28app%29/page.vue) · ⚠️ `apps/web/gone.vue`');
  });

  it('shows the whole body, its paragraphs joined, never cut short', () =>
  {
    const root = makeRepo();
    write(root, '.project/assumptions/20261115-long.md', entryText({ id: '20261115-long' }, `${'word '.repeat(80)}END\n\nSecond paragraph.`));
    const line = sectionOf(generate(root), ASSUMPTIONS);
    assert.match(line, /^- \[20261115-long\]\(assumptions\/20261115-long\.md\) · confirms: \*\*unassigned\*\*\\\n {2}(word ){80}END Second paragraph\.$/);
  });

  it('shows only the text before its sections: its Context stays in the record', () =>
  {
    const root = makeRepo();
    write(root, '.project/assumptions/20261118-hero.md', entryText({ id: '20261118-hero', by: 'conductor' }, [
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

  it('has no ref line, even when the record has a ref', () =>
  {
    const root = makeRepo();
    write(root, '.project/assumptions/20261115-ref.md', entryText({ id: '20261115-ref', ref: '20261110-provider' }, 'Text.'));
    assert.doesNotMatch(sectionOf(generate(root), ASSUMPTIONS), /↪/);
  });
});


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


describe('Markdown in the text of the records', () =>
{
  // The text of one question, as the Waiting on humans section shows it under its bullet:
  const questionLine = (text) =>
  {
    const root = makeRepo();
    write(root, '.project/questions/20261201-q.md', entryText({ id: '20261201-q', to: 'developer' }, text));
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
    write(root, '.project/questions/20261201-q.md', entryText({ id: '20261201-q', to: 'developer' }, 'Ends with a backslash \\'));
    write(root, '.project/assumptions/20261201-a.md', entryText({ id: '20261201-a', files: 'a.vue' }, 'Ends with a backslash \\'));
    const status = generate(root);

    assert.equal(sectionOf(status, WAITING).split('\n').slice(2).join('\n'), '- [20261201-q](questions/20261201-q.md)\\\n  Ends with a backslash \\\\');
    assert.equal(sectionOf(status, ASSUMPTIONS), '- [20261201-a](assumptions/20261201-a.md) · confirms: **unassigned**\\\n  Ends with a backslash \\\\\\\n  📄 [a.vue](../a.vue)');
  });

  it('escapes the id, the recipient, who made an assumption, a decision title and a commit subject', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', JSON.stringify({ roles: [{ roleType: 'copy_writer', identifier: 'jane_doe@example.com' }] }));
    commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    write(root, '.project/questions/20261201-q_one.md', entryText({ id: '20261201-q_one', to: 'copy_writer' }, 'Text.'));
    write(root, '.project/assumptions/20261201-a.md', entryText({ id: '20261201-a', by: 'jane_doe@example.com', to: 'copy_writer' }, '**Bold** summary.'));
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


describe('Out-of-harness changes', () =>
{
  const TASK_TRAILER = 'Task: 20261110-contact-form';

  // A repo with the config commit in the middle of its history:
  const setup = () =>
  {
    const root = makeRepo();
    write(root, 'src/before.js', 'a');
    commit(root, ['feat: before the harness']);
    write(root, '.project/config.json', '{}');
    commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    const shas = {};
    write(root, 'src/task.js', 'a');
    commit(root, ['feat: a task', TASK_TRAILER]);
    write(root, 'src/cleanup.js', 'a');
    commit(root, ['refactor: a cleanup', 'Cleanup: unused-keys']);
    write(root, 'src/tweak.js', 'a');
    commit(root, ['fix: a tweak', 'Tweak: button-color']);
    write(root, 'src/own.js', 'a');
    shas.own = commit(root, ['feat: a developer change'], 'other@example.com');
    write(root, '.project/status.md', 'only status');
    commit(root, ['chore: status only']);
    write(root, '.project/status.md', 'status and code');
    write(root, 'src/mixed.js', 'a');
    commit(root, ['feat: code with status']);
    write(root, 'src/bump.js', 'a');
    commit(root, ['chore(deps): bump a package'], '49699333+dependabot[bot]@users.noreply.github.com', 'dependabot[bot]');
    write(root, 'src/renovate.js', 'a');
    commit(root, ['chore(deps): update a package'], 'bot@renovateapp.example', 'Renovate Bot');
    write(root, 'src/body.js', 'a');
    commit(root, ['feat: trailer-like text in the body', 'Task: not a trailer because more text follows', 'Closing paragraph.']);
    return {
      root,
      shas,
    };
  };

  // Not listed: commits before the config one, with a Task, Setup or Cleanup trailer, that only touch `.project/`, or by a bot:
  it('lists the commits no harness step explains, oldest first, with the author', () =>
  {
    const { root } = setup();
    const lines = sectionOf(generate(root), OUT_OF_HARNESS).split('\n');
    assert.equal(lines.length, 4);
    assert.match(lines[0], /^- `[0-9a-f]{7}` fix: a tweak \(dev@example\.com\)$/);    assert.match(lines[1], /^- `[0-9a-f]{7}` feat: a developer change \(other@example\.com\)$/);
    assert.match(lines[2], /^- `[0-9a-f]{7}` feat: code with status \(dev@example\.com\)$/);
    assert.match(lines[3], /^- `[0-9a-f]{7}` feat: trailer-like text in the body /);
  });

  it('ignores commits that only touch non-ASCII paths under .project/, which git would quote', () =>
  {
    const { root } = setup();
    git(root, 'config', 'core.quotepath', 'true');
    write(root, '.project/décision.md', 'by hand');
    write(root, '.project/decisions/20261125-café.md', entryText({ id: '20261125-café', title: 'Café' }, '## Context'));
    commit(root, ['docs: a decision by hand, with accents']);
    write(root, 'src/café.js', 'a');
    commit(root, ['feat: a change to a non-ASCII file']);

    const section = sectionOf(generate(root), OUT_OF_HARNESS);
    assert.doesNotMatch(section, /with accents/);
    assert.match(section, /a change to a non-ASCII file/);
    assert.equal(sectionOf(generate(root), DECISIONS), '- [20261125-café](decisions/20261125-caf%C3%A9.md) · Café');
  });

  it('ignores merge commits but lists the commits they bring in', () =>
  {
    const { root } = setup();
    git(root, 'switch', '-q', '-c', 'feature');
    write(root, 'src/feature.js', 'a');
    commit(root, ['feat: on the feature branch']);
    git(root, 'switch', '-q', 'main');
    write(root, 'src/main.js', 'a');
    commit(root, ['feat: on main meanwhile', TASK_TRAILER]);
    git(root, 'merge', '-q', '--no-ff', '-m', 'Merge branch feature', 'feature');
    const section = sectionOf(generate(root), OUT_OF_HARNESS);
    assert.doesNotMatch(section, /Merge branch feature/);
    assert.match(section, /feat: on the feature branch/);
  });

  it('stops listing the commits a Reviewed trailer names, by short or full sha, one or many', () =>
  {
    const { root, shas } = setup();
    write(root, 'src/second.js', 'a');
    const second = commit(root, ['feat: a second developer change']);
    write(root, 'src/reviewing.js', 'a');
    commit(root, ['test: close the review', `Task: 20261120-review\nReviewed: 0000000 ${shas.own.slice(0, 7)}\nReviewed: ${second}`]);
    const section = sectionOf(generate(root), OUT_OF_HARNESS);
    assert.doesNotMatch(section, /a developer change|a second developer change/);
    assert.match(section, /a tweak/);
  });

  it('lists a commit again when the Reviewed sha is too short to trust', () =>
  {
    const { root, shas } = setup();
    write(root, 'src/reviewing.js', 'a');
    commit(root, ['test: close the review', `Task: 20261120-review\nReviewed: ${shas.own.slice(0, 3)}`]);
    assert.match(sectionOf(generate(root), OUT_OF_HARNESS), /a developer change/);
  });

  it('says so when nothing is left', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', '{}');
    commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    assert.equal(sectionOf(generate(root), OUT_OF_HARNESS), 'No out-of-harness changes.');
  });

  it('does not take an empty trailer value for a harness trailer, even with another trailer after it', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', '{}');
    commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    write(root, 'src/empty.js', 'a');
    commit(root, ['feat: an empty task', 'Task:\nCo-Authored-By: Someone <someone@example.com>']);
    write(root, 'src/real.js', 'a');
    commit(root, ['feat: a real task', 'Task: 20261110-real\nCo-Authored-By: Someone <someone@example.com>']);
    const section = sectionOf(generate(root), OUT_OF_HARNESS);
    assert.match(section, /an empty task/);
    assert.doesNotMatch(section, /a real task/);
  });

  it('says the history could not be read when git log fails, not that nothing changed', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', '{}');
    commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    git(root, 'config', 'log.date', 'bogus');
    const section = sectionOf(generate(root), OUT_OF_HARNESS);
    assert.match(section, /^The git history could not be read/);
    assert.doesNotMatch(section, /No out-of-harness changes/);
  });

  it('says so in a shallow clone instead of listing from a partial history', () =>
  {
    const source = makeRepo();
    write(source, '.project/config.json', '{}');
    commit(source, ['chore: set up the harness', 'Setup: init-harness']);
    write(source, 'src/own.js', 'a');
    commit(source, ['feat: a developer change']);
    const root = join(makeTempDir(), 'clone');
    git(source, 'clone', '-q', '--depth', '1', `file://${source.replaceAll('\\', '/')}`, root);
    const section = sectionOf(generate(root), OUT_OF_HARNESS);
    assert.match(section, /^This is a shallow clone/);
    assert.doesNotMatch(section, /No out-of-harness changes|a developer change/);
  });
});


describe('roles in config.json', () =>
{
  const role = (roleType, identifier) => ({
    roleType,
    identifier,
  });

  // A repo with a question and an assumption for a copywriter, one for the lead developer and one for a designer:
  const setup = (roles) =>
  {
    const root = makeRepo();
    if (roles !== undefined) write(root, '.project/config.json', typeof roles === 'string' ? roles : JSON.stringify({ roles }));
    write(root, '.project/questions/20261110-tone.md', entryText({
      id: '20261110-tone',
      to: 'copywriter',
      blocking: 'false',
    }, 'Is the tone formal?'));
    write(root, '.project/questions/20261111-grid.md', entryText({
      id: '20261111-grid',
      to: 'lead-developer',
      blocking: 'true',
    }, 'How many columns?'));
    write(root, '.project/questions/20261112-icons.md', entryText({
      id: '20261112-icons',
      to: 'designer',
      blocking: 'false',
    }, 'Which icon set?'));
    write(root, '.project/assumptions/20261113-hero.md', entryText({
      id: '20261113-hero',
      to: 'copywriter',
      files: 'apps/web/app/pages/index.vue',
    }, 'Placeholder hero copy.'));
    return root;
  };

  const headings = (status) => sectionOf(status, WAITING).split('\n').filter((line) => line.startsWith('###'));

  // The problems of the setup's records are not what these tests are about:
  const configChecks = (status) => sectionOf(status, CHECKS).split('\n').filter((line) => !/\]\((questions|assumptions)\//.test(line));

  it('shows the identifiers after a matching roleType, sorted without regard to case and without repeats', () =>
  {
    const status = generate(setup([
      role('copywriter', 'Joe'),
      role('copywriter', 'jane@example.com'),
      role('copywriter', 'Joe'),
      role('designer', 'Dana'),
    ]));
    assert.deepEqual(headings(status), ['### 👤 copywriter (jane@example.com, Joe)', '### 👤 designer (Dana)', '### 👤 lead-developer']);
    assert.match(sectionOf(status, ASSUMPTIONS), /confirms: \*\*copywriter \(jane@example\.com, Joe\)\*\*\\\n/);
  });

  it('shows the plain value for a roleType without identifier, and for one that is not listed', () =>
  {
    const status = generate(setup([
      role('copywriter'),
      role('photographer', 'Pat'),
    ]));
    assert.deepEqual(headings(status), ['### 👤 copywriter', '### 👤 designer', '### 👤 lead-developer']);
    assert.match(sectionOf(status, ASSUMPTIONS), /confirms: \*\*copywriter\*\*\\\n/);
    assert.deepEqual(configChecks(status), ['- ⚠️ No package.json at the project root.']);
  });

  it('shows the to: value as it is with no roles, no config or an unreadable one', () =>
  {
    for (const roles of [[], undefined, '{ nope', JSON.stringify({ roles: 'copywriter' }), '{}'])
    {
      const status = generate(setup(roles));
      assert.deepEqual(headings(status), ['### 👤 copywriter', '### 👤 designer', '### 👤 lead-developer'], String(roles));
      assert.match(sectionOf(status, ASSUMPTIONS), /confirms: \*\*copywriter\*\*\\\n/, String(roles));
    }
  });

  it('skips an entry without a string roleType or with a non-string identifier, and names it in Checks', () =>
  {
    const root = setup([
      'designer',
      { identifier: 'Nobody' },
      role('designer', 42),
      role('designer', null),
      null,
      role('copywriter', 'jane@example.com'),
      role('designer', 'Dana'),
    ]);
    write(root, 'package.json', FULL_PACKAGE);
    const status = generate(root);
    assert.deepEqual(headings(status), ['### 👤 copywriter (jane@example.com)', '### 👤 designer (Dana)', '### 👤 lead-developer']);
    assert.deepEqual(configChecks(status).map((line) => line.match(/`roles\[\d\]`/)?.[0]), [
      '`roles[0]`',
      '`roles[1]`',
      '`roles[2]`',
      '`roles[3]`',
      '`roles[4]`',
    ]);
    assert.match(configChecks(status)[0], /^- ⚠️ `roles\[0\]` in \[`\.project\/config\.json`\]\(config\.json\) is skipped: it needs a string `roleType`/);
  });

  it('names an unreadable config, or roles that are not a list, in Checks', () =>
  {
    assert.deepEqual(configChecks(generate(setup('{ nope'))), ['- ⚠️ No package.json at the project root.', '- ⚠️ [`.project/config.json`](config.json) is not valid JSON.']);
    assert.deepEqual(configChecks(generate(setup('{ "roles": "copywriter" }'))), ['- ⚠️ No package.json at the project root.', '- ⚠️ `roles` in [`.project/config.json`](config.json) is not a list.']);
  });
});


describe('Checks', () =>
{
  it('lists the package.json scripts that are missing', () =>
  {
    const root = makeRepo();
    write(root, 'package.json', JSON.stringify({ scripts: { lint: 'eslint .' } }));
    assert.deepEqual(sectionOf(generate(root), CHECKS).split('\n'), [
      `- ⚠️ ${PACKAGE_LINK} has no \`lint:fix\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`typecheck\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`test\` script.`,
      `- ⚠️ ${PACKAGE_LINK} has no \`test:e2e\` script.`,
    ]);
  });

  it('flags a package.json that is not valid JSON, and a missing one', () =>
  {
    const root = makeRepo();
    write(root, 'package.json', '{ nope');
    assert.equal(sectionOf(generate(root), CHECKS), `- ⚠️ ${PACKAGE_LINK} is not valid JSON.`);
    rmSync(join(root, 'package.json'));
    assert.equal(sectionOf(generate(root), CHECKS), '- ⚠️ No package.json at the project root.');
  });

  it('passes when the scripts are all there', () =>
  {
    const root = makeRepo();
    write(root, 'package.json', FULL_PACKAGE);
    assert.equal(sectionOf(generate(root), CHECKS), '✅ All checks pass.');
  });
});


describe('Checks of the records', () =>
{
  const CONFIG_LINK = '[`.project/config.json`](config.json)';
  const RECIPIENTS = `\`developer\`, \`lead-developer\`, \`tech-lead\` or a \`roleType\` in ${CONFIG_LINK}`;
  const TITLES = ['Context', 'Decision', 'Alternatives', 'Consequences'];
  const CONTEXT = ['## Context', '', 'The design names none.', ''];
  const FORMAL = ['1. **Formal**', '   - Confidence: 🟢 high', '   - Risks:', '     - cold for a consumer brand'];

  // The Checks of a repo with a record of the kind that passes them: `changes` apply to its fields and `body` replaces its own:
  const checksOf = (kind, { changes = {}, body, roles } = {}) =>
  {
    const { folder, fields, body: validBody } = RECORDS[kind];
    const root = makeRepo();
    write(root, 'package.json', FULL_PACKAGE);
    if (roles !== undefined) write(root, '.project/config.json', JSON.stringify({ roles }));
    write(root, `.project/${folder}/${fields.id}.md`, entryText({ ...fields, ...changes }, body ?? validBody));
    return sectionOf(generate(root), CHECKS).split('\n');
  };

  // The line of a problem of the record of a kind (the file is the record's own, the id is the one the link shows):
  const problem = (kind, text, id = RECORDS[kind].fields.id) => `- ⚠️ [${id}](${RECORDS[kind].folder}/${RECORDS[kind].fields.id}.md) ${text}`;

  const questionBody = (...parts) => ['Is the tone formal?', '', ...parts.flat()].join('\n');

  const optionsSection = (...lines) => ['## Options', '', ...lines];

  // A decision with each of its sections, but those it skips or leaves empty:
  const decisionBody = (skipped = [], empty = []) => TITLES
    .filter((title) => !skipped.includes(title))
    .map((title) => `## ${title}\n\n${empty.includes(title) ? '' : `The ${title} text.`}\n`)
    .join('\n');

  it('passes a record of each kind that follows its format', () =>
  {
    for (const kind of Object.keys(RECORDS)) assert.deepEqual(checksOf(kind), ['✅ All checks pass.'], kind);
  });

  it('passes what is optional or only sometimes needed: a ref, a basis-ref, a quoted source, an approval, a built-in or role recipient', () =>
  {
    const roles = [{ roleType: 'copywriter' }];
    assert.deepEqual(checksOf('question', { changes: { ref: 'nothing-like-it' } }), ['✅ All checks pass.']);
    assert.deepEqual(checksOf('question', { changes: { to: 'tech-lead' } }), ['✅ All checks pass.']);
    assert.deepEqual(checksOf('question', { changes: { to: 'copywriter' }, roles }), ['✅ All checks pass.']);
    assert.deepEqual(checksOf('assumption', { changes: { by: 'jane@example.com', to: 'copywriter' }, roles }), ['✅ All checks pass.']);
    assert.deepEqual(checksOf('decision', { changes: { 'by': '"client: marketing lead"', 'basis': 'stakeholder', 'basis-ref': 'kickoff call notes', 'approved-by': 'lead@example.com', 'approved-on': '2026-11-05' } }), ['✅ All checks pass.']);
    assert.deepEqual(checksOf('decision', { changes: { 'basis': 'evidence', 'basis-ref': 'https://example.com/benchmark' } }), ['✅ All checks pass.']);
  });

  it('names a field a record lacks, or leaves empty', () =>
  {
    for (const kind of Object.keys(RECORDS))
    {
      for (const name of Object.keys(RECORDS[kind].fields))
      {
        assert.deepEqual(checksOf(kind, { changes: { [name]: undefined } }), [problem(kind, `has no \`${name}\`.`)], `${kind} ${name}`);
        assert.deepEqual(checksOf(kind, { changes: { [name]: '' } }), [problem(kind, `has no \`${name}\`.`)], `${kind} ${name} empty`);
      }
    }
  });

  it('names a field whose value is not one the format allows', () =>
  {
    for (const [kind, name, value, expected] of [
      ['question', 'to', 'nobody', RECIPIENTS],
      ['question', 'blocking', 'yes', '`true` or `false`'],
      ['question', 'date', '12/11/2026', 'YYYY-MM-DD'],
      ['question', 'date', '2026-1-2', 'YYYY-MM-DD'],
      ['assumption', 'by', 'someone', 'an email or `conductor`'],
      ['assumption', 'to', 'Nobody', RECIPIENTS],
      ['assumption', 'date', 'soon', 'YYYY-MM-DD'],
      ['decision', 'proposed-by', 'someone', 'an email or `conductor`'],
      ['decision', 'basis', 'guess', '`evidence`, `stakeholder` or `reasoning`'],
      ['decision', 'reversible', 'maybe', '`true` or `false`'],
      ['decision', 'date', '2026-11', 'YYYY-MM-DD'],
    ])
    {
      assert.deepEqual(checksOf(kind, { changes: { [name]: value } }), [problem(kind, `has a \`${name}\` that is not ${expected}.`)], `${kind} ${name}`);
    }
  });

  it('names an id that is not the file name', () =>
  {
    for (const kind of Object.keys(RECORDS))
    {
      assert.deepEqual(checksOf(kind, { changes: { id: '20260101-other' } }), [problem(kind, 'has a `id` that is not its file name.', '20260101-other')], kind);
    }
  });

  it('takes a roleType of config.json as a recipient only when it is listed with a string roleType', () =>
  {
    assert.deepEqual(checksOf('question', { changes: { to: 'designer' }, roles: [{ roleType: 'copywriter' }] }), [problem('question', `has a \`to\` that is not ${RECIPIENTS}.`)]);
    assert.deepEqual(checksOf('question', { changes: { to: 'designer' }, roles: [{ roleType: 'designer', identifier: 'Dana' }] }), ['✅ All checks pass.']);
  });

  it('asks for a basis-ref only when the basis is evidence or stakeholder', () =>
  {
    for (const basis of ['evidence', 'stakeholder']) assert.deepEqual(checksOf('decision', { changes: { basis } }), [problem('decision', 'has no `basis-ref`.')], basis);
    assert.deepEqual(checksOf('decision', { changes: { basis: 'reasoning' } }), ['✅ All checks pass.']);
  });

  it('names a question or an assumption with no text before its first section', () =>
  {
    for (const kind of ['question', 'assumption'])
    {
      const { body } = RECORDS[kind];
      assert.deepEqual(checksOf(kind, { body: body.slice(body.indexOf('## Context')) }), [problem(kind, 'has no text before its first section.')], kind);
    }
  });

  it('names a section that is missing or empty, and takes a subsection with text as text', () =>
  {
    for (const kind of ['question', 'assumption'])
    {
      const { body } = RECORDS[kind];
      const text = body.slice(0, body.indexOf('## Context'));
      const options = body.slice(body.indexOf('## Options'));
      const rest = kind === 'question' ? options : '';
      assert.deepEqual(checksOf(kind, { body: `${text}${rest}` }), [problem(kind, 'has no `## Context` section.')], `${kind} missing`);
      assert.deepEqual(checksOf(kind, { body: `${text}## Context\n\n${rest}` }), [problem(kind, 'has an empty `## Context` section.')], `${kind} empty`);
      assert.deepEqual(checksOf(kind, { body: `${text}## Context\n\n### Checked\n\n${rest}` }), [problem(kind, 'has an empty `## Context` section.')], `${kind} heading only`);
      assert.deepEqual(checksOf(kind, { body: `${text}## Context\n\n### Checked\n\nThe design.\n\n${rest}` }), ['✅ All checks pass.'], `${kind} subsection`);
    }
  });

  it('names each ADR section that is missing or empty', () =>
  {
    assert.deepEqual(checksOf('decision', { body: decisionBody() }), ['✅ All checks pass.']);
    for (const title of TITLES)
    {
      assert.deepEqual(checksOf('decision', { body: decisionBody([title]) }), [problem('decision', `has no \`## ${title}\` section.`)], `${title} missing`);
      assert.deepEqual(checksOf('decision', { body: decisionBody([], [title]) }), [problem('decision', `has an empty \`## ${title}\` section.`)], `${title} empty`);
    }
  });

  it('names an Options section that is missing or empty, without more problems about its options', () =>
  {
    assert.deepEqual(checksOf('question', { body: questionBody(CONTEXT) }), [problem('question', 'has no `## Options` section.')]);
    assert.deepEqual(checksOf('question', { body: questionBody(CONTEXT, optionsSection()) }), [problem('question', 'has an empty `## Options` section.')]);
  });

  it('accepts one to three options, with sub-bullets at any indentation', () =>
  {
    assert.deepEqual(checksOf('question', { body: questionBody(CONTEXT, optionsSection(...FORMAL)) }), ['✅ All checks pass.']);
    assert.deepEqual(checksOf('question', { body: questionBody(CONTEXT, optionsSection(...FORMAL, ...FORMAL, ...FORMAL)) }), ['✅ All checks pass.']);
    assert.deepEqual(checksOf('question', { body: questionBody(CONTEXT, optionsSection('1. **Formal**', '  - Confidence: 🔴 low', '  - Risks:', '    - cold', '    - stiff')) }), ['✅ All checks pass.']);
  });

  it('names what is wrong with the options, numbering the option it is in', () =>
  {
    for (const [name, lines, expected] of [
      ['no option', ['Some prose.'], ['has no numbered option under `## Options`.']],
      ['four options', [...FORMAL, ...FORMAL, ...FORMAL, ...FORMAL], ['has more than 3 options.']],
      ['an option not in bold', ['1. Formal', ...FORMAL.slice(1)], ['option 1 is not written `N. **option**`.']],
      ['no confidence', ['1. **Formal**', '   - Risks:', '     - cold'], ['option 1 has no `- Confidence:` line.']],
      ['a level that is not listed', ['1. **Formal**', '   - Confidence: high', '   - Risks:', '     - cold'], ['option 1 has a confidence that is not 🟢 high, 🟡 medium or 🔴 low.']],
      ['no risks', ['1. **Formal**', '   - Confidence: 🟢 high'], ['option 1 has no `- Risks:` line.']],
      ['risks with nothing under it', ['1. **Formal**', '   - Confidence: 🟢 high', '   - Risks:'], ['option 1 lists no risk under `- Risks:`.']],
      ['a risk that is not nested', ['1. **Formal**', '   - Confidence: 🟢 high', '   - Risks:', '   - cold'], ['option 1 lists no risk under `- Risks:`.']],
      ['the second option bare', [...FORMAL, '2. **Casual**'], ['option 2 has no `- Confidence:` line.', 'option 2 has no `- Risks:` line.']],
    ])
    {
      assert.deepEqual(checksOf('question', { body: questionBody(CONTEXT, optionsSection(...lines)) }), expected.map((text) => problem('question', text)), name);
    }
  });

  it('puts each problem on its own line, with a link to its record: package and config first, then decisions, questions and assumptions by id', () =>
  {
    const root = makeRepo();
    write(root, 'package.json', JSON.stringify({ scripts: { 'lint': 'eslint .', 'lint:fix': 'x', 'typecheck': 'x', 'test': 'x' } }));
    write(root, '.project/config.json', JSON.stringify({ roles: [42] }));
    for (const [kind, id] of [['assumption', '20261113-hero'], ['question', '20261112-icons'], ['decision', '20261102-b'], ['decision', '20261101-a']])
    {
      write(root, `.project/${RECORDS[kind].folder}/${id}.md`, entryText({ ...RECORDS[kind].fields, id, date: 'never' }, RECORDS[kind].body));
    }

    const [packageLine, rolesLine, ...records] = sectionOf(generate(root), CHECKS).split('\n');
    assert.equal(packageLine, `- ⚠️ ${PACKAGE_LINK} has no \`test:e2e\` script.`);
    assert.match(rolesLine, /^- ⚠️ `roles\[0\]` in /);
    assert.deepEqual(records, [
      '- ⚠️ [20261101-a](decisions/20261101-a.md) has a `date` that is not YYYY-MM-DD.',
      '- ⚠️ [20261102-b](decisions/20261102-b.md) has a `date` that is not YYYY-MM-DD.',
      '- ⚠️ [20261112-icons](questions/20261112-icons.md) has a `date` that is not YYYY-MM-DD.',
      '- ⚠️ [20261113-hero](assumptions/20261113-hero.md) has a `date` that is not YYYY-MM-DD.',
    ]);
  });

  it('lists every problem of a record, in the order of its file: fields, text, sections', () =>
  {
    const root = makeRepo();
    write(root, 'package.json', FULL_PACKAGE);
    write(root, '.project/questions/20261112-bare.md', entryText({ id: '20261112-bare' }, '## Options\n\n1. **Formal**'));
    assert.deepEqual(sectionOf(generate(root), CHECKS).split('\n'), [
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no `to`.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no `blocking`.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no `date`.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no text before its first section.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) has no `## Context` section.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) option 1 has no `- Confidence:` line.',
      '- ⚠️ [20261112-bare](questions/20261112-bare.md) option 1 has no `- Risks:` line.',
    ]);
  });

  it('ignores the README of each folder', () =>
  {
    const root = makeRepo();
    write(root, 'package.json', FULL_PACKAGE);
    for (const { folder } of Object.values(RECORDS)) write(root, `.project/${folder}/README.md`, '# What goes here\n');
    assert.equal(sectionOf(generate(root), CHECKS), '✅ All checks pass.');
  });
});


describe('files that start with a byte order mark', () =>
{
  const BOM = '﻿';

  it('reads config.json, package.json and the entries, as PowerShell 5.1 writes them', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', `${BOM}${JSON.stringify({ roles: [{ roleType: 'copywriter', identifier: 'jane@example.com' }] })}`);
    write(root, 'package.json', `${BOM}${FULL_PACKAGE}`);
    write(root, '.project/questions/20261110-tone.md', `${BOM}${entryText({ ...RECORDS.question.fields, id: '20261110-tone', to: 'copywriter', blocking: 'true' }, RECORDS.question.body)}`);
    write(root, '.project/assumptions/20261113-hero.md', `${BOM}${entryText({ ...RECORDS.assumption.fields, to: 'copywriter' }, RECORDS.assumption.body)}`);
    write(root, '.project/decisions/20261101-grid.md', `${BOM}${entryText({ ...RECORDS.decision.fields, id: '20261101-grid', title: 'Twelve column grid' }, RECORDS.decision.body)}`);
    const status = generate(root);

    assert.equal(sectionOf(status, CHECKS), '✅ All checks pass.');
    assert.match(sectionOf(status, WAITING), /^### 👤 copywriter \(jane@example\.com\)\n\n- 🚨 \*\*Blocking\*\* · \[20261110-tone\]\(questions\/20261110-tone\.md\)\\\n {2}Is the tone formal\?/);
    assert.match(sectionOf(status, ASSUMPTIONS), /^- \[20261113-hero\]\(assumptions\/20261113-hero\.md\) · by conductor · confirms: \*\*copywriter \(jane@example\.com\)\*\*\\\n {2}Placeholder hero copy\./);
    assert.equal(sectionOf(status, DECISIONS), '- [20261101-grid](decisions/20261101-grid.md) · Twelve column grid');
  });
});


describe('determinism', () =>
{
  it('writes the same file twice and leaves git clean once committed', () =>
  {
    const root = makeRepo();
    write(root, 'package.json', JSON.stringify({ scripts: { lint: 'eslint .' } }));
    write(root, 'src/before.js', 'a');
    commit(root, ['feat: before the harness']);
    write(root, '.project/config.json', '{}');
    commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    write(root, 'src/own.js', 'a');
    commit(root, ['feat: a developer change']);
    write(root, '.project/questions/20261112-a.md', entryText({
      id: '20261112-a',
      to: 'developer',
      blocking: 'true',
    }, 'A question?'));
    write(root, '.project/assumptions/20261113-grid.md', entryText({
      id: '20261113-grid',
      to: 'designer',
      files: 'a.scss',
    }, 'A grid.'));
    write(root, '.project/decisions/20261114-font.md', entryText({
      id: '20261114-font',
      title: 'Font',
    }, '## Context'));

    const first = generate(root);
    const second = generate(root);
    assert.equal(first, second);

    commit(root, ['chore: status']);
    const third = generate(root);
    assert.equal(third, first);
    assert.equal(git(root, 'status', '--porcelain'), '');
  });

  it('holds no timestamp, branch or HEAD sha', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', '{}');
    const head = commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    git(root, 'switch', '-q', '-c', 'some-unique-branch');
    const status = generate(root);
    assert.doesNotMatch(status, /some-unique-branch/);
    assert.ok(!status.includes(head.slice(0, 7)));
    assert.doesNotMatch(status, /\d{4}-\d{2}-\d{2}T|\d{2}:\d{2}:\d{2}/);
  });
});
