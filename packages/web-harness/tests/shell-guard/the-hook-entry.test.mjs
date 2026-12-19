import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decisionOf, reasonOf } from '../helpers.mjs';
import { check, onFeature, onMain } from './fixtures.mjs';


describe('shell-guard hook entry', () =>
{
  it('prints a deny decision as PreToolUse JSON and exits 0', () =>
  {
    const result = check('git push origin main', { cwd: onMain });

    assert.equal(result.status, 0);
    assert.equal(result.output.hookSpecificOutput.hookEventName, 'PreToolUse');
    assert.equal(decisionOf(result), 'deny');
    assert.match(reasonOf(result), /main, dev and the default branch are never pushed to/);
  });

  it('prints nothing for a command it allows', () =>
  {
    const result = check('git push origin feat/contact-form', { cwd: onFeature });

    assert.equal(result.status, 0);
    assert.equal(result.output, null);
  });

  it('denies in bypass-permissions mode too, as it never asks', () =>
  {
    const result = check('cat .env', { mode: 'bypassPermissions' });

    assert.equal(result.status, 0);
    assert.equal(decisionOf(result), 'deny');
    assert.match(reasonOf(result), /\.env/);
  });
});
