import assert from 'node:assert/strict';
import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { git, makeFolder } from '../helpers.mjs';
import { DECISIONS, OUT_OF_HARNESS, commit, generate, makeRepo, sectionOf, write } from './fixtures.mjs';
import { writeRecord } from './records.mjs';


describe('Out-of-harness changes', () =>
{
  const TASK_TRAILER = 'Task: 20261110-contact-form';

  // A repo with the config commit in the middle of its history:
  const build = () =>
  {
    const root = makeRepo();
    write(root, 'src/before.js', 'a');
    commit(root, ['feat: before the harness']);
    write(root, '.project/config.json', '{}');
    commit(root, ['chore: set up the harness', 'Setup: init-harness']);
    const shas = {};
    write(root, 'src/task.js', 'a');
    commit(root, ['feat: a task', TASK_TRAILER]);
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

  // The repo is built once, as its many commits cost more than the tests: each test gets a copy of it, history included:
  let built = null;
  const setup = () =>
  {
    built ??= build();
    const root = makeFolder();
    cpSync(built.root, root, { recursive: true });

    return {
      root,
      shas: built.shas,
    };
  };

  // Not listed: commits before the config one, with a Task or Setup trailer, that only touch `.project/`, or by a bot:
  it('lists the commits no harness step explains, oldest first, with the author', () =>
  {
    const { root } = setup();
    const lines = sectionOf(generate(root), OUT_OF_HARNESS).split('\n');
    assert.equal(lines.length, 4);
    assert.match(lines[0], /^- `[0-9a-f]{7}` fix: a tweak \(dev@example\.com\)$/);
    assert.match(lines[1], /^- `[0-9a-f]{7}` feat: a developer change \(other@example\.com\)$/);
    assert.match(lines[2], /^- `[0-9a-f]{7}` feat: code with status \(dev@example\.com\)$/);
    assert.match(lines[3], /^- `[0-9a-f]{7}` feat: trailer-like text in the body /);
  });

  it('ignores commits that only touch non-ASCII paths under .project/, which git would quote', () =>
  {
    const { root } = setup();
    git(root, ['config', 'core.quotepath', 'true']);
    write(root, '.project/décision.md', 'by hand');
    writeRecord(root, 'decision', { id: '20261125-café', title: 'Café' }, '## Context');
    commit(root, ['docs: a decision by hand, with accents']);
    write(root, 'src/café.js', 'a');
    commit(root, ['feat: a change to a non-ASCII file']);

    const section = sectionOf(generate(root), OUT_OF_HARNESS);
    assert.doesNotMatch(section, /with accents/);
    assert.match(section, /a change to a non-ASCII file/);
    assert.equal(sectionOf(generate(root), DECISIONS), '- [20261125-café](decisions/20261125-caf%C3%A9.md)\\\n  Café');
  });

  it('ignores merge commits but lists the commits they bring in', () =>
  {
    const { root } = setup();
    git(root, ['switch', '-q', '-c', 'feature']);
    write(root, 'src/feature.js', 'a');
    commit(root, ['feat: on the feature branch']);
    git(root, ['switch', '-q', 'main']);
    write(root, 'src/main.js', 'a');
    commit(root, ['feat: on main meanwhile', TASK_TRAILER]);
    git(root, ['merge', '-q', '--no-ff', '-m', 'Merge branch feature', 'feature']);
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
    git(root, ['config', 'log.date', 'bogus']);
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
    const root = join(makeFolder(), 'clone');
    git(source, ['clone', '-q', '--depth', '1', `file://${source.replaceAll('\\', '/')}`, root]);
    const section = sectionOf(generate(root), OUT_OF_HARNESS);
    assert.match(section, /^This is a shallow clone/);
    assert.doesNotMatch(section, /No out-of-harness changes|a developer change/);
  });
});
