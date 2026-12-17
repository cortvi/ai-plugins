import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { entryText } from '../helpers.mjs';
import { readJson } from '../plugin-files/fixtures.mjs';
import { ASSUMPTIONS, CHECKS, WAITING, generate, makeRepo, put, sectionOf, write } from './fixtures.mjs';


describe('roles in config.json', () =>
{
  const role = (roleType, identifier) => ({
    roleType,
    identifier,
  });

  // Gives the config of a repo these roles (undefined: no config, a string: the text of the file):
  const configure = (root, roles) => put(root, '.project/config.json', roles === undefined ? null : typeof roles === 'string' ? roles : JSON.stringify({ roles }));

  // A repo with a question and an assumption for a copywriter, one for the lead developer and one for a designer:
  const setup = (roles) =>
  {
    const root = makeRepo();
    configure(root, roles);
    write(root, '.project/questions/20261110-tone.md', entryText({
      id: '20261110-tone',
      to: 'copywriter',
      blocking: 'false',
    }, '## Question\n\nIs the tone formal?'));
    write(root, '.project/questions/20261111-grid.md', entryText({
      id: '20261111-grid',
      to: 'lead-developer',
      blocking: 'true',
    }, '## Question\n\nHow many columns?'));
    write(root, '.project/questions/20261112-icons.md', entryText({
      id: '20261112-icons',
      to: 'designer',
      blocking: 'false',
    }, '## Question\n\nWhich icon set?'));
    write(root, '.project/assumptions/20261113-hero.md', entryText({
      id: '20261113-hero',
      to: 'copywriter',
      files: 'apps/web/app/pages/index.vue',
    }, '## Assumption\n\nPlaceholder hero copy.'));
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
    assert.deepEqual(configChecks(status), []);
  });

  it('finds no problem in the roles of the init-harness config.json template', () =>
  {
    const { roles } = readJson('skills', 'init-harness', 'files', '.project', 'config.json');
    const status = generate(setup(roles));
    assert.deepEqual(headings(status), ['### 👤 copywriter', '### 👤 designer', '### 👤 lead-developer']);
    assert.deepEqual(configChecks(status), []);
  });

  it('shows the to: value as it is with no roles, no config or an unreadable one', () =>
  {
    const root = setup();
    for (const roles of [undefined, [], '{ nope', JSON.stringify({ roles: 'copywriter' }), '{}'])
    {
      configure(root, roles);
      const status = generate(root);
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
    const root = setup('{ nope');
    assert.deepEqual(configChecks(generate(root)), ['- ⚠️ [`.project/config.json`](config.json) is not valid JSON.']);

    configure(root, '{ "roles": "copywriter" }');
    assert.deepEqual(configChecks(generate(root)), ['- ⚠️ `roles` in [`.project/config.json`](config.json) is not a list.']);
  });
});
