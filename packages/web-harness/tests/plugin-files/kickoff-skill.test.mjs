import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readText } from './fixtures.mjs';


describe('plugin files the kickoff skill', () =>
{
  const text = readText('skills', 'kickoff', 'SKILL.md');

  it('stops without .project/ and sends the developer to init-harness', () =>
  {
    assert.match(text, /If `\.project\/` is missing, tell the developer to run `\/init-harness` and stop/);
  });

  it('puts the brief before the stack fit check and commits with the kickoff trailer', () =>
  {
    assert.ok(text.indexOf('## Part 1: the brief') < text.indexOf('## Part 2: the stack fit check'));
    assert.match(text, /trailer `Setup: kickoff`/);
  });

  it('writes the plan to stack.md for approval and applies nothing before it', () =>
  {
    assert.match(text, /writes the remodel plan to `\.project\/stack\.md` for approval/);
    assert.match(text, /Nothing changes in the project until the lead developer approves it/);
  });

  it('re-runs from stack.md, not from the commit body', () =>
  {
    assert.match(text, /Read `\.project\/stack\.md` and re-apply it/);
    assert.doesNotMatch(text, /git log/);
    assert.doesNotMatch(text, /body of the last/);
  });

  it('does not carry the plan in the commit body', () =>
  {
    assert.match(text, /The plan is in `\.project\/stack\.md`, so the body needs only the why/);
  });
});
