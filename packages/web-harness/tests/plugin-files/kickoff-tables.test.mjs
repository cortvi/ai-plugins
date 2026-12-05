import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { listFiles, readText } from './fixtures.mjs';


// A table cell holds a short value (a name, a status, a path): prose goes in a list:
const MAX_CELL = 80;


describe('plugin files the kickoff tables', () =>
{
  const markdownFiles = listFiles('skills/kickoff').filter((name) => name.endsWith('.md'));
  const cellsOf = (name) => readText('skills', 'kickoff', name)
    .split('\n')
    .filter((line) => line.startsWith('|') && !/^\|[-| ]+\|$/.test(line))
    .flatMap((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));

  it('keeps every cell short', () =>
  {
    for (const name of markdownFiles)
    {
      for (const cell of cellsOf(name)) assert.ok(cell.length <= MAX_CELL, `${name} has a cell that is not a short value: ${cell}`);
    }
  });

  it('reports with a short-value table and a note bullet per area', () =>
  {
    const text = readText('skills', 'kickoff', 'SKILL.md');

    assert.match(text, /One table, with short values only/);
    assert.match(text, /columns Area and Result/);
    assert.match(text, /a bullet for each area that needs a note/);
  });
});
