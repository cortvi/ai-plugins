import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { KICKOFF_DIR, listFiles, skillLinks } from './fixtures.mjs';


describe('plugin files the kickoff links', () =>
{
  const markdownFiles = listFiles('skills/kickoff').filter((name) => name.endsWith('.md'));
  const linksOf = (name) => skillLinks('kickoff', name);

  it('points every link at a file or folder that exists', () =>
  {
    for (const name of markdownFiles)
    {
      for (const link of linksOf(name)) assert.ok(existsSync(join(KICKOFF_DIR, link)), `${name} links ${link}, which does not exist`);
    }
  });

  it('links every procedure file from SKILL.md', () =>
  {
    const links = linksOf('SKILL.md');

    for (const name of markdownFiles.filter((file) => file !== 'SKILL.md')) assert.ok(links.includes(name), `SKILL.md does not link ${name}`);
  });
});
