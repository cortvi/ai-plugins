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

  it('names workers that exist', () =>
  {
    const workers = [...bullets.find((bullet) => bullet.startsWith('- Workers:')).matchAll(/`([\w-]+)`/g)].map((match) => match[1]);

    assert.ok(workers.length > 0);
    for (const worker of workers.filter((name) => name !== 'web-harness')) assert.ok(existsSync(join(PLUGIN_ROOT, 'agents', `${worker}.md`)), worker);
  });
});
