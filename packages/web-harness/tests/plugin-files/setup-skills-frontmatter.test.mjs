import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readText } from './fixtures.mjs';


// The skills the developer starts: the model never does:
const SETUP_SKILLS = ['init-harness', 'kickoff'];


describe('plugin files the setup skills frontmatter', () =>
{
  for (const skill of SETUP_SKILLS)
  {
    const frontmatter = readText('skills', skill, 'SKILL.md').split('\n---\n')[0];

    it(`${skill} is named after its folder and only the developer runs it`, () =>
    {
      assert.match(frontmatter, new RegExp(`^name: ${skill}$`, 'm'));
      assert.match(frontmatter, /^disable-model-invocation: true$/m);
    });
  }

  it('init-harness hands over to kickoff in a new session and refuses work until then', () =>
  {
    const text = readText('skills', 'init-harness', 'SKILL.md');

    assert.match(text, /new Claude Code session at the repo root/);
    assert.match(text, /run `\/kickoff`/);
    assert.match(text, /refuse any request/);
  });
});
