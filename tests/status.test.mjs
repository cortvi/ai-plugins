import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';


const SCRIPT_PATH = fileURLToPath(new URL('../plugin/skills/init-harness/files/.project/scripts/status.mjs', import.meta.url));
const TEMP_DIRS = [];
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
  ...Object.entries(fields).map(([key, value]) => `${key}: ${value}`),
  '---',
  '',
  body,
  '',
].join('\n');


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
    assert.equal(sectionOf(status, 'Waiting on humans'), 'No open questions.');
    assert.equal(sectionOf(status, 'Open assumptions'), 'No open assumptions.');
    assert.equal(sectionOf(status, 'Decisions'), 'No decisions recorded.');
    assert.match(sectionOf(status, 'Out-of-harness changes'), /^No commit has added `\.project\/config\.json` yet/);
    assert.match(sectionOf(status, 'Checks'), /^- No package\.json/);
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
    assert.equal(sectionOf(status, 'Waiting on humans'), 'No open questions.');
    assert.equal(sectionOf(status, 'Open assumptions'), 'No open assumptions.');
    assert.equal(sectionOf(status, 'Decisions'), 'No decisions recorded.');
  });

  it('has the sections in order and no section about plans, specs or blocked decisions', () =>
  {
    const titles = [...generate(makeRepo()).matchAll(/^## (.+)$/gm)].map((match) => match[1]);
    assert.deepEqual(titles, ['Waiting on humans', 'Open assumptions', 'Decisions', 'Out-of-harness changes', 'Checks']);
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
    const waiting = sectionOf(generate(setup()), 'Waiting on humans');
    assert.deepEqual(waiting.split('\n').filter((line) => line.startsWith('###')), ['### copywriter', '### developer', '### lead-developer']);
    assert.match(waiting, new RegExp([
      '### developer\\n\\n',
      '- 20261111-grid \\(blocking\\): How many columns\\? \\(`\\.project/questions/20261111-grid\\.md`\\)\\n',
      '- 20261112-late: Which icon set\\? \\(`\\.project/questions/20261112-late\\.md`\\)\\n\\n',
      '### lead-developer\\n\\n',
      '- 20261112-form-consent \\(blocking\\): Which consent text\\? \\[ref: 20261112-form-provider\\] ',
    ].join('')));
  });

  it('shows each entry with its file path', () =>
  {
    const waiting = sectionOf(generate(setup()), 'Waiting on humans');
    for (const id of ['20261110-copywriter', '20261111-grid', '20261112-copy', '20261112-form-consent', '20261112-late'])
    {
      assert.ok(waiting.includes(`(\`.project/questions/${id}.md\`)`), id);
    }
  });

  it('joins a question written over several lines into one line', () =>
  {
    const waiting = sectionOf(generate(setup()), 'Waiting on humans');
    assert.match(waiting, /^- 20261112-copy: Who writes the copy\? And the footer\. \(/m);
  });

  it('files a question with no recipient under unassigned and falls back to the file name for the id', () =>
  {
    const root = makeRepo();
    write(root, '.project/questions/20261113-orphan.md', 'Just text, no frontmatter.\n');
    assert.match(sectionOf(generate(root), 'Waiting on humans'), /^### unassigned\n\n- 20261113-orphan: Just text, no frontmatter\. \(`/);
  });

  it('reads files with Windows line endings', () =>
  {
    const root = makeRepo();
    write(root, '.project/questions/20261114-crlf.md', entryText({
      id: '20261114-crlf',
      to: 'developer',
      blocking: 'true',
    }, 'Does it work?').replace(/\n/g, '\r\n'));
    const waiting = sectionOf(generate(root), 'Waiting on humans');
    assert.match(waiting, /^### developer\n\n- 20261114-crlf \(blocking\): Does it work\? \(`[^`]+`\)$/);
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

  it('lists one line per assumption, sorted by id, with who confirms it, its files and its path', () =>
  {
    assert.deepEqual(sectionOf(generate(setup()), 'Open assumptions').split('\n'), [
      '- 20261112-copy: Placeholder hero copy [to: lead-developer, files: apps/web/app/pages/index.vue] (`.project/assumptions/20261112-copy.md`)',
      '- 20261113-grid: Built a twelve column grid. [to: designer, files: apps/web/app/assets/scss/_grid.scss apps/web/app/components/layout/grid.vue] (`.project/assumptions/20261113-grid.md`)',
      '- 20261114-bare: no description [to: unassigned] (`.project/assumptions/20261114-bare.md`)',
    ]);
  });

  it('cuts a long first line at a word', () =>
  {
    const root = makeRepo();
    write(root, '.project/assumptions/20261115-long.md', entryText({ id: '20261115-long' }, `${'word '.repeat(80)}END`));
    const line = sectionOf(generate(root), 'Open assumptions');
    assert.match(line, /^- 20261115-long: (word ){10,}word\.\.\. \[to: unassigned\]/);
    assert.doesNotMatch(line, /END/);
  });
});


describe('Decisions', () =>
{
  it('lists one line per ADR with its id, title and path, sorted by id', () =>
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

    assert.deepEqual(sectionOf(generate(root), 'Decisions').split('\n'), [
      '- 20261101-grid: Twelve column grid (`.project/decisions/20261101-grid.md`)',
      '- 20261112-form-provider: Form provider: Formspree (`.project/decisions/20261112-form-provider.md`)',
      '- 20261120-no-title: 20261120-no-title (`.project/decisions/20261120-no-title.md`)',
    ]);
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

  it('lists commits with no harness trailer, oldest first, with the author', () =>
  {
    const { root } = setup();
    const lines = sectionOf(generate(root), 'Out-of-harness changes').split('\n');
    assert.equal(lines.length, 4);
    assert.match(lines[0], /^- `[0-9a-f]{7}` fix: a tweak \(dev@example\.com\)$/);
    assert.match(lines[1], /^- `[0-9a-f]{7}` feat: a developer change \(other@example\.com\)$/);
    assert.match(lines[2], /^- `[0-9a-f]{7}` feat: code with status \(dev@example\.com\)$/);
    assert.match(lines[3], /^- `[0-9a-f]{7}` feat: trailer-like text in the body /);
  });

  it('ignores commits before the one that added the config', () =>
  {
    const { root } = setup();
    assert.doesNotMatch(sectionOf(generate(root), 'Out-of-harness changes'), /before the harness|set up the harness/);
  });

  it('ignores commits with a Task, Setup or Cleanup trailer, and no longer knows Tweak', () =>
  {
    const { root } = setup();
    const section = sectionOf(generate(root), 'Out-of-harness changes');
    assert.doesNotMatch(section, /a task|a cleanup/);
    assert.match(section, /a tweak/);
  });

  it('ignores commits that only touch .project/ but not ones that also touch code', () =>
  {
    const { root } = setup();
    const section = sectionOf(generate(root), 'Out-of-harness changes');
    assert.doesNotMatch(section, /status only/);
    assert.match(section, /code with status/);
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

    const section = sectionOf(generate(root), 'Out-of-harness changes');
    assert.doesNotMatch(section, /with accents/);
    assert.match(section, /a change to a non-ASCII file/);
    assert.match(sectionOf(generate(root), 'Decisions'), /20261125-café: Café/);
  });

  it('ignores bot commits', () =>
  {
    const { root } = setup();
    assert.doesNotMatch(sectionOf(generate(root), 'Out-of-harness changes'), /bump a package|update a package/);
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
    const section = sectionOf(generate(root), 'Out-of-harness changes');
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
    const section = sectionOf(generate(root), 'Out-of-harness changes');
    assert.doesNotMatch(section, /a developer change|a second developer change/);
    assert.match(section, /a tweak/);
  });

  it('lists a commit again when the Reviewed sha is too short to trust', () =>
  {
    const { root, shas } = setup();
    write(root, 'src/reviewing.js', 'a');
    commit(root, ['test: close the review', `Task: 20261120-review\nReviewed: ${shas.own.slice(0, 3)}`]);
    assert.match(sectionOf(generate(root), 'Out-of-harness changes'), /a developer change/);
  });

  it('says so when nothing is left', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', '{}');
    commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    assert.equal(sectionOf(generate(root), 'Out-of-harness changes'), 'No out-of-harness changes.');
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
    const section = sectionOf(generate(root), 'Out-of-harness changes');
    assert.match(section, /an empty task/);
    assert.doesNotMatch(section, /a real task/);
  });

  it('says the history could not be read when git log fails, not that nothing changed', () =>
  {
    const root = makeRepo();
    write(root, '.project/config.json', '{}');
    commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    git(root, 'config', 'log.date', 'bogus');
    const section = sectionOf(generate(root), 'Out-of-harness changes');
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
    const section = sectionOf(generate(root), 'Out-of-harness changes');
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

  const headings = (status) => sectionOf(status, 'Waiting on humans').split('\n').filter((line) => line.startsWith('###'));

  it('shows the identifiers after a matching roleType, sorted without regard to case and without repeats', () =>
  {
    const status = generate(setup([
      role('copywriter', 'Joe'),
      role('copywriter', 'jane@example.com'),
      role('copywriter', 'Joe'),
      role('designer', 'Dana'),
    ]));
    assert.deepEqual(headings(status), ['### copywriter (jane@example.com, Joe)', '### designer (Dana)', '### lead-developer']);
    assert.match(sectionOf(status, 'Open assumptions'), /\[to: copywriter \(jane@example\.com, Joe\), files: apps\/web\/app\/pages\/index\.vue\]/);
  });

  it('shows the plain value for a roleType without identifier, and for one that is not listed', () =>
  {
    const status = generate(setup([
      role('copywriter'),
      role('photographer', 'Pat'),
    ]));
    assert.deepEqual(headings(status), ['### copywriter', '### designer', '### lead-developer']);
    assert.match(sectionOf(status, 'Open assumptions'), /\[to: copywriter, files:/);
    assert.equal(sectionOf(status, 'Checks'), '- No package.json at the project root.');
  });

  it('writes the same file whatever the order of the entries', () =>
  {
    const roles = [role('copywriter', 'jane@example.com'), role('copywriter', 'Joe'), role('designer', 'Dana')];
    assert.equal(generate(setup(roles)), generate(setup([...roles].reverse())));
  });

  it('shows the to: value as it is with no roles, no config or an unreadable one', () =>
  {
    for (const roles of [[], undefined, '{ nope', JSON.stringify({ roles: 'copywriter' }), '{}'])
    {
      const status = generate(setup(roles));
      assert.deepEqual(headings(status), ['### copywriter', '### designer', '### lead-developer'], String(roles));
      assert.match(sectionOf(status, 'Open assumptions'), /\[to: copywriter, files:/, String(roles));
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
    assert.deepEqual(headings(status), ['### copywriter (jane@example.com)', '### designer (Dana)', '### lead-developer']);
    assert.deepEqual(sectionOf(status, 'Checks').split('\n').map((line) => line.match(/`roles\[\d\]`/)?.[0]), [
      '`roles[0]`',
      '`roles[1]`',
      '`roles[2]`',
      '`roles[3]`',
      '`roles[4]`',
    ]);
    assert.match(sectionOf(status, 'Checks'), /^- `roles\[0\]` in `\.project\/config\.json` is skipped: it needs a string `roleType`/);
  });

  it('names an unreadable config, or roles that are not a list, in Checks', () =>
  {
    assert.equal(sectionOf(generate(setup('{ nope')), 'Checks'), '- No package.json at the project root.\n- `.project/config.json` is not valid JSON.');
    assert.match(sectionOf(generate(setup('{ "roles": "copywriter" }')), 'Checks'), /^- No package\.json at the project root\.\n- `roles` in `\.project\/config\.json` is not a list\.$/);
  });

  it('passes the Checks when every entry is fine', () =>
  {
    const root = setup([role('copywriter', 'jane@example.com'), role('designer')]);
    write(root, 'package.json', FULL_PACKAGE);
    assert.equal(sectionOf(generate(root), 'Checks'), 'All checks pass.');
  });
});


describe('Checks', () =>
{
  it('lists the package.json scripts that are missing', () =>
  {
    const root = makeRepo();
    write(root, 'package.json', JSON.stringify({ scripts: { lint: 'eslint .' } }));
    assert.deepEqual(sectionOf(generate(root), 'Checks').split('\n'), [
      '- package.json has no `lint:fix` script.',
      '- package.json has no `typecheck` script.',
      '- package.json has no `test` script.',
      '- package.json has no `test:e2e` script.',
    ]);
  });

  it('flags a package.json that is not valid JSON, and a missing one', () =>
  {
    const root = makeRepo();
    write(root, 'package.json', '{ nope');
    assert.equal(sectionOf(generate(root), 'Checks'), '- package.json is not valid JSON.');
    rmSync(join(root, 'package.json'));
    assert.equal(sectionOf(generate(root), 'Checks'), '- No package.json at the project root.');
  });

  it('passes when the scripts are all there', () =>
  {
    const root = makeRepo();
    write(root, 'package.json', FULL_PACKAGE);
    assert.equal(sectionOf(generate(root), 'Checks'), 'All checks pass.');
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
    write(root, '.project/questions/20261110-tone.md', `${BOM}${entryText({ id: '20261110-tone', to: 'copywriter', blocking: 'true' }, 'Is the tone formal?')}`);
    write(root, '.project/assumptions/20261113-hero.md', `${BOM}${entryText({ id: '20261113-hero', to: 'copywriter' }, 'Placeholder hero copy.')}`);
    write(root, '.project/decisions/20261101-grid.md', `${BOM}${entryText({ id: '20261101-grid', title: 'Twelve column grid' }, '## Context')}`);
    const status = generate(root);

    assert.equal(sectionOf(status, 'Checks'), 'All checks pass.');
    assert.match(sectionOf(status, 'Waiting on humans'), /^### copywriter \(jane@example\.com\)\n\n- 20261110-tone \(blocking\): Is the tone formal\?/);
    assert.match(sectionOf(status, 'Open assumptions'), /^- 20261113-hero: Placeholder hero copy\. \[to: copywriter \(jane@example\.com\)\]/);
    assert.equal(sectionOf(status, 'Decisions'), '- 20261101-grid: Twelve column grid (`.project/decisions/20261101-grid.md`)');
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
