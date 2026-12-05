import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readText } from './fixtures.mjs';


describe('plugin files the kickoff apply step', () =>
{
  const text = readText('skills', 'kickoff', 'apply.md');

  it('starts only from an approved stack.md and applies what the file says', () =>
  {
    assert.match(text, /Start only once `\.project\/stack\.md` is approved/);
    assert.match(text, /match `## Remodel`/);
    assert.match(text, /`## Config`/);
  });

  it('takes the expected scripts from stack.md, not from a list in the status script', () =>
  {
    assert.match(text, /each script in `## Expected scripts`/);
    assert.doesNotMatch(text, /EXPECTED_SCRIPTS/);
  });
});
