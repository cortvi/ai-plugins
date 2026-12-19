import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decisionOf, reasonOf } from '../helpers.mjs';
import { check, root } from './fixtures.mjs';


describe('cms-guard hook entry', () =>
{
  it('prints an ask decision as PreToolUse JSON and exits 0', () =>
  {
    const result = check(root, 'sanity datasets delete production');

    assert.equal(result.status, 0);
    assert.equal(result.output.hookSpecificOutput.hookEventName, 'PreToolUse');
    assert.equal(decisionOf(result), 'ask');
    assert.match(reasonOf(result), /protected "production".* Approve only if the lead developer authorized this write\.$/);
  });

  it('prints nothing for a command it allows', () =>
  {
    const result = check(root, 'sanity datasets delete staging');

    assert.equal(result.status, 0);
    assert.equal(result.output, null);
  });

  it('prints nothing when the command names no CMS CLI', () =>
  {
    const result = check(root, 'pnpm lint');

    assert.equal(result.status, 0);
    assert.equal(result.output, null);
  });
});
