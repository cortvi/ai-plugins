import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decisionOf, reasonOf } from '../helpers.mjs';
import { check, root } from './fixtures.mjs';


// How the hook decides in each permission mode is tested once, in `tests/shared/ask-or-deny.test.mjs`:
describe('cms-guard bypassPermissions', () =>
{
  it('denies what it asks about otherwise', () =>
  {
    const result = check(root, 'sanity datasets delete production', 'Bash', 'bypassPermissions');

    assert.equal(result.status, 0);
    assert.equal(decisionOf(result), 'deny');
    assert.ok(reasonOf(result).includes('production'), reasonOf(result));
  });

  it('allows what is not protected', () =>
  {
    const result = check(root, 'sanity datasets delete staging', 'Bash', 'bypassPermissions');

    assert.equal(result.status, 0);
    assert.equal(decisionOf(result), null, reasonOf(result));
  });
});
