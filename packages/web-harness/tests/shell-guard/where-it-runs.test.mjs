import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decisionOf } from '../helpers.mjs';
import { bare, check } from './fixtures.mjs';


describe('shell-guard where it runs', () =>
{
  it('is active in a folder that is not a git repo', () =>
  {
    assert.equal(decisionOf(check('git push origin main', { cwd: bare })), 'deny');
    assert.equal(decisionOf(check('cat .env', { cwd: bare })), 'deny');
  });
});
