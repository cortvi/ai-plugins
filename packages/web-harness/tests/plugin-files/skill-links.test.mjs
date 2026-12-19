import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { listFiles, skillLinks } from './fixtures.mjs';


describe('plugin skills links', () =>
{
  const skills = listFiles('skills');

  it('finds the skills to check', () =>
  {
    assert.ok(skills.length >= 6, skills.join(', '));
    for (const skill of skills) assert.ok(existsSync(join(PLUGIN_ROOT, 'skills', skill, 'SKILL.md')), `skills/${skill} has no SKILL.md`);
  });

  for (const skill of skills)
  {
    const markdownFiles = listFiles(`skills/${skill}`).filter((name) => name.endsWith('.md'));

    it(`${skill}: every link points at a file or folder that exists`, () =>
    {
      for (const name of markdownFiles)
      {
        for (const link of skillLinks(skill, name)) assert.ok(existsSync(join(PLUGIN_ROOT, 'skills', skill, link)), `${name} links ${link}, which does not exist`);
      }
    });

    it(`${skill}: SKILL.md links every Markdown file beside it`, () =>
    {
      const links = skillLinks(skill, 'SKILL.md');

      for (const name of markdownFiles.filter((file) => file !== 'SKILL.md')) assert.ok(links.includes(name), `SKILL.md does not link ${name}`);
    });
  }
});
