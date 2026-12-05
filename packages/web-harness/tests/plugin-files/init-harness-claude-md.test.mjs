import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { readText } from './fixtures.mjs';


describe('plugin files the init-harness CLAUDE.md', () =>
{
  const template = readText('skills', 'init-harness', 'files', 'CLAUDE.md');
  const lines = template.split('\n');
  // The bullets under `## Process`:
  const processStart = lines.indexOf('## Process') + 1;
  const processEnd = lines.findIndex((line, index) => index > processStart && line.startsWith('## '));
  const bullets = lines.slice(processStart, processEnd).filter((line) => line.startsWith('- '));

  it('does not say how the plugin loads: a project that reads it has the plugin', () =>
  {
    assert.equal(lines.some((line) => line.startsWith('- Plugin:')), false);
    assert.doesNotMatch(template, /trust/i);
  });

  it('indexes the harness files and the README under Process, and has no README section index', () =>
  {
    const expected = [
      '.project/config.json', 'web-harness:Conductor', '`implementer`, `tester`, `web-tester`, `reviewer`', '.project/status.md',
      '.project/coverage.md', '.project/decisions/', '.project/questions/', '.project/assumptions/', 'emoji.md',
      'Run, build, deploy, env vars', 'Branches, commits, PRs, CI: README',
    ];

    assert.equal(bullets.length, 8, bullets.join('\n'));
    for (const fragment of expected) assert.ok(bullets.some((bullet) => bullet.includes(fragment)), `no Process bullet with "${fragment}"`);
    assert.equal(lines.some((line) => line.startsWith('## Project (README')), false);
  });

  it('names workers that exist', () =>
  {
    const workers = [...bullets.find((bullet) => bullet.startsWith('- Workers:')).matchAll(/`([\w-]+)`/g)].map((match) => match[1]);

    assert.ok(workers.length > 0);
    for (const worker of workers.filter((name) => name !== 'web-harness')) assert.ok(existsSync(join(PLUGIN_ROOT, 'agents', `${worker}.md`)), worker);
  });
});
