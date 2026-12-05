import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readText } from './fixtures.mjs';


describe('plugin files the kickoff approval', () =>
{
  const text = readText('skills', 'kickoff', 'approval.md');

  it('covers the brief and the stack plan, with flat frontmatter', () =>
  {
    assert.match(text, /`\.project\/brief\.md` and `\.project\/stack\.md`/);
    assert.match(text, /`approved-by` is the lead developer's git email, `approved` the date \(`YYYY-MM-DD`\)/);
  });

  it('lets only the lead developer approve, with an explicit yes in chat', () =>
  {
    assert.match(text, /Only the lead developer approves: `leadDeveloper` in `\.project\/config\.json`/);
    assert.match(text, /explicit yes in chat/);
  });

  it('has a developer who is not the lead commit the file unapproved and stop', () =>
  {
    assert.match(text, /commit the file unapproved/);
  });

  it('clears the approval on any later change', () =>
  {
    assert.match(text, /Any later change to the file clears both fields/);
  });

  it('is linked from the brief and the stack fit check', () =>
  {
    for (const name of ['write-brief.md', 'stack-fit.md']) assert.match(readText('skills', 'kickoff', name), /\$\{CLAUDE_SKILL_DIR\}\/approval\.md/, name);
  });
});
