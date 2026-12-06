import { join } from 'node:path';
import { describe, it } from 'node:test';
import { KICKOFF_DIR, assertFilesExist, listFiles, readText, tableTargets } from './fixtures.mjs';


const KICKOFF_FILES = join(KICKOFF_DIR, 'files');
// Rows of the file table that merge into a project file instead of copying one from `files/`:
const MERGE_ONLY_TARGETS = new Set(['package.json']);


describe('plugin files the kickoff file table', () =>
{
  it('has every file it copies under files/', () =>
  {
    const targets = tableTargets('skills', 'kickoff', 'apply.md').filter((target) => !MERGE_ONLY_TARGETS.has(target));

    assertFilesExist(KICKOFF_FILES, targets);
  });

  it('has every files/ path the kickoff skill files mention', () =>
  {
    const mentioned = listFiles('skills/kickoff')
      .filter((name) => name.endsWith('.md'))
      .flatMap((name) => [...readText('skills', 'kickoff', name).matchAll(/(?<![\w-])files\/([\w./-]*)/g)].map((match) => match[1].replace(/[.,;:]+$/, '')));

    assertFilesExist(KICKOFF_FILES, [...new Set(mentioned)]);
  });
});
