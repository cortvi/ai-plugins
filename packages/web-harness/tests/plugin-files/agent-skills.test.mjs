import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseFrontmatter } from '../../plugin/scripts/shared/frontmatter.mjs';
import { agentSkills, listFiles, readText } from './fixtures.mjs';


describe('plugin files the workers preload', () =>
{
  const agents = listFiles('agents').filter((name) => name.endsWith('.md'));
  const skills = listFiles('skills');

  it('has the workers', () =>
  {
    assert.ok(agents.length >= 4, agents.join(', '));
  });

  for (const agent of agents)
  {
    it(`${agent} preloads worker-rules, and only skills a model may start`, () =>
    {
      const preloaded = agentSkills(agent);

      assert.ok(preloaded.includes('worker-rules'), `${agent} does not preload worker-rules`);
      for (const skill of preloaded)
      {
        assert.ok(skills.includes(skill), `${agent} preloads ${skill}, which is not a skill`);
        assert.notEqual(parseFrontmatter(readText('skills', skill, 'SKILL.md')).data['disable-model-invocation'], 'true', `${agent} preloads ${skill}, which sets disable-model-invocation: a preloaded skill can't`);
      }
    });
  }
});
