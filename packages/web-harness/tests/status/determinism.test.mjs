import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { entryText } from '../helpers.mjs';
import { commit, generate, git, makeRepo, write } from './fixtures.mjs';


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
    }, '## Question\n\nA question?'));
    write(root, '.project/assumptions/20261113-grid.md', entryText({
      id: '20261113-grid',
      to: 'designer',
      files: 'a.scss',
    }, '## Assumption\n\nA grid.'));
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
