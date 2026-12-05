import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readText } from './fixtures.mjs';


const SECTIONS = ['Stack', 'Config', 'Expected scripts', 'Remodel', 'App-code changes'];


describe('plugin files the kickoff stack plan', () =>
{
  const text = readText('skills', 'kickoff', 'stack-fit.md');
  const template = text.match(/```markdown\n([\s\S]*?)```/)?.[1] ?? '';

  it('has a template with flat, empty approval fields and the five sections in order', () =>
  {
    assert.match(template, /^---\napproved-by:\napproved:\n---\n/);
    assert.deepEqual([...template.matchAll(/^## (.+)$/gm)].map((match) => match[1]), SECTIONS);
  });

  it('lists the expected scripts as one bullet per name in backticks', () =>
  {
    const scripts = template.split('## Expected scripts')[1].split('## Remodel')[0];

    assert.deepEqual([...scripts.matchAll(/^- `([^`]+)`$/gm)].map((match) => match[1]), ['lint', 'test']);
  });

  it('writes the remodel as bullets with the part in bold, not as a table', () =>
  {
    const remodel = template.split('## Remodel')[1].split('## App-code changes')[0];

    assert.match(remodel, /^- \*\*.+\*\*: (Keep|Prune|Adapt)$/m);
    assert.doesNotMatch(remodel, /^\|/m);
    assert.doesNotMatch(text, /Propose the remodel as one table/);
  });

  it('applies nothing before the lead developer approves the file', () =>
  {
    assert.match(text, /Nothing is applied until it is approved/);
    assert.match(text, /only once it is approved/);
  });

  it('interviews with the numbered question format', () =>
  {
    assert.match(text, /numbered list in the format of Conductor's Communication rules/);
    assert.match(text, /`Best guess:` and `Why it matters:`/);
  });
});
