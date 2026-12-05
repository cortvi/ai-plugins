import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readText } from './fixtures.mjs';


const SECTIONS = ['What', 'Why', 'For whom', 'Quality priorities', 'Constraints', 'Out of scope'];


describe('plugin files the kickoff brief', () =>
{
  const text = readText('skills', 'kickoff', 'write-brief.md');
  const template = text.match(/```markdown\n([\s\S]*?)```/)?.[1] ?? '';

  it('has a template with flat, empty approval fields and the six sections in order', () =>
  {
    assert.match(template, /^---\napproved-by:\napproved:\n---\n/);
    assert.deepEqual([...template.matchAll(/^## (.+)$/gm)].map((match) => match[1]), SECTIONS);
  });

  it('lets only the lead developer approve, with an explicit yes in chat', () =>
  {
    assert.match(text, /Only the lead developer approves: `leadDeveloper` in `\.project\/config\.json`/);
    assert.match(text, /explicit yes in chat/);
  });
});
