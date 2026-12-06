import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { listFiles, skillLinks } from './fixtures.mjs';


describe('plugin files the pr skill links', () =>
{
  const PR_DIR = join(PLUGIN_ROOT, 'skills', 'pr');
  const markdownFiles = listFiles('skills/pr').filter((name) => name.endsWith('.md'));
  const linksOf = (name) => skillLinks('pr', name);

  it('has the topic files', () =>
  {
    assert.deepEqual(markdownFiles, ['SKILL.md', 'briefing.md', 'review.md']);
  });

  it('points every link at a file or folder that exists', () =>
  {
    for (const name of markdownFiles)
    {
      for (const link of linksOf(name)) assert.ok(existsSync(join(PR_DIR, link)), `${name} links ${link}, which does not exist`);
    }
  });

  it('links every topic file from SKILL.md', () =>
  {
    const links = linksOf('SKILL.md');

    for (const name of markdownFiles.filter((file) => file !== 'SKILL.md')) assert.ok(links.includes(name), `SKILL.md does not link ${name}`);
  });
});
