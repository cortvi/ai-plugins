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

  it('drafts the brief and proposes what is missing, marking each proposal', () =>
  {
    assert.match(text, /drafted, not transcribed/);
    assert.match(text, /Mark each proposal `\(proposed\)`/);
    assert.doesNotMatch(text, /in the developer's words/);
  });

  it('never proposes a fact about the client', () =>
  {
    assert.match(text, /never a fact about the client/);
  });

  it('hands the approval to approval.md', () =>
  {
    assert.match(text, /\$\{CLAUDE_SKILL_DIR\}\/approval\.md/);
  });
});
