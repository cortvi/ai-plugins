import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ASSUMPTIONS, BRIEF, CHECKS, DECISIONS, OUT_OF_HARNESS, WAITING, commit, generate, makeRepo, sectionOf, write } from './fixtures.mjs';


describe('an empty project', () =>
{
  it('says so in one line per section, with no folders at all', () =>
  {
    const status = generate(makeRepo());
    assert.equal(sectionOf(status, BRIEF), '- ⚠️ No brief yet: the developer runs `/kickoff`.');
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
    assert.deepEqual(titles, [BRIEF, WAITING, ASSUMPTIONS, DECISIONS, OUT_OF_HARNESS, CHECKS]);
  });
});
