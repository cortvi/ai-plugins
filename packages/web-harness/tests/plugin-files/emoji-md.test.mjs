import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { readText } from './fixtures.mjs';


// An emoji with its variation selector, if it has one (`↪` is one too):
const EMOJI_PATTERN = /\p{Extended_Pictographic}️?/gu;


describe('plugin files emoji.md', () =>
{
  // The first column of each table row, past the header:
  const listed = readText('emoji.md').split('\n').filter((line) => line.startsWith('| ')).slice(1).map((line) => line.split('|')[1].trim());
  // Every script of the init skill, whatever its folders:
  const scripts = readdirSync(join(PLUGIN_ROOT, 'skills', 'init-harness', 'files', '.project', 'scripts'), { recursive: true }).filter((file) => file.endsWith('.mjs'));
  const sources = [
    ...scripts.map((file) => readText('skills', 'init-harness', 'files', '.project', 'scripts', file)),
    readText('output-styles', 'conductor.md'),
  ];
  const used = sources.flatMap((text) => text.match(EMOJI_PATTERN) ?? []);

  it('lists each emoji once', () =>
  {
    assert.deepEqual(listed, [...new Set(listed)]);
  });

  it('lists every emoji the status and coverage scripts and the conductor style use, and no other', () =>
  {
    assert.deepEqual([...listed].sort(), [...new Set(used)].sort());
  });

  it('is named by the template CLAUDE.md', () =>
  {
    assert.ok(readText('skills', 'init-harness', 'files', 'CLAUDE.md').includes('`.claude/skills/web-harness/emoji.md`'));
  });
});
