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
});
