import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALL_PASS, ASSUMPTIONS, CHECKS, DECISIONS, KICKOFF, NO_BRIEF, NO_FIT, NO_TECH_LEAD, OUT_OF_HARNESS, WAITING, commit, generate, makeRepo, sectionOf, write } from './fixtures.mjs';


describe('an empty project', () =>
{
  it('says so in one line per section, with no folders at all', () =>
  {
    const status = generate(makeRepo());
    assert.deepEqual(sectionOf(status, KICKOFF).split('\n'), [
      '- ⚠️ No brief yet: the developer runs `/kickoff`.',
      '- ⚠️ No harness fit yet: `/kickoff` writes it once the brief is approved.',
      NO_TECH_LEAD,
    ]);
    assert.equal(sectionOf(status, WAITING), 'No open questions.');
    assert.equal(sectionOf(status, ASSUMPTIONS), 'No open assumptions.');
    assert.equal(sectionOf(status, DECISIONS), 'No decisions recorded.');
    assert.match(sectionOf(status, OUT_OF_HARNESS), /^No commit has added \[`\.project\/config\.json`\]\(config\.json\) yet/);
    assert.equal(sectionOf(status, CHECKS), ALL_PASS);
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
    assert.deepEqual(titles, [KICKOFF, WAITING, ASSUMPTIONS, DECISIONS, OUT_OF_HARNESS, CHECKS]);
  });
});
