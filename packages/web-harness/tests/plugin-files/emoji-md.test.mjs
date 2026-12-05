import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { readText } from './fixtures.mjs';


// An emoji with its variation selector, if it has one (`↪` is one too):
const EMOJI_PATTERN = /\p{Extended_Pictographic}️?/gu;
// The plugin scripts folders that write the generated files, with the code they share:
const GENERATORS = ['status', 'coverage', 'shared'];


describe('plugin files emoji.md', () =>
{
  // The first column of each table row, past the header:
  const listed = readText('emoji.md').split('\n').filter((line) => line.startsWith('| ')).slice(1).map((line) => line.split('|')[1].trim());
  // Every script that generates status.md and coverage.md, whatever its folders:
  const scripts = GENERATORS.flatMap((folder) => readdirSync(join(PLUGIN_ROOT, 'scripts', folder), { recursive: true }).filter((file) => file.endsWith('.mjs')).map((file) => join(folder, file)));
  const sources = [
    ...scripts.map((file) => readText('scripts', file)),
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
