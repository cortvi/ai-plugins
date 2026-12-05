import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { listFiles, readText } from './fixtures.mjs';


const KICKOFF = join(PLUGIN_ROOT, 'skills', 'kickoff');


describe('plugin files the kickoff links', () =>
{
  const markdownFiles = listFiles('skills/kickoff').filter((name) => name.endsWith('.md'));
  // Every `${CLAUDE_SKILL_DIR}/<path>` a file names, as the path:
  const linksOf = (name) => [...readText('skills', 'kickoff', name).matchAll(/\$\{CLAUDE_SKILL_DIR\}\/([^\s)`]+)/g)].map((match) => match[1].replace(/[.,;:]+$/, ''));

  it('finds the SKILL.md and its procedure files', () =>
  {
    assert.deepEqual(markdownFiles, ['SKILL.md', 'apply.md', 'approval.md', 'stack-fit.md', 'write-brief.md']);
  });

  it('points every link at a file or folder that exists', () =>
  {
    for (const name of markdownFiles)
    {
      for (const link of linksOf(name)) assert.ok(existsSync(join(KICKOFF, link)), `${name} links ${link}, which does not exist`);
    }
  });

  it('links every procedure file from SKILL.md', () =>
  {
    const links = linksOf('SKILL.md');

    for (const name of markdownFiles.filter((file) => file !== 'SKILL.md')) assert.ok(links.includes(name), `SKILL.md does not link ${name}`);
  });

  it('keeps the old init-harness paths out of the kickoff files', () =>
  {
    for (const name of markdownFiles) assert.doesNotMatch(readText('skills', 'kickoff', name), /init-harness\/files/, name);
  });
});
