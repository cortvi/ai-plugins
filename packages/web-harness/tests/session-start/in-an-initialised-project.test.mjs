import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { contextOf, makeReadyRepo, start } from './fixtures.mjs';


describe('session-start in an initialised project', () =>
{
  it('injects the git email and nothing else when all is in place', () =>
  {
    const root = makeReadyRepo({ email: 'lead@example.com' });

    assert.equal(contextOf(start(root)), 'Git email: lead@example.com.');
  });

  it('says when the git email is not set', () =>
  {
    const root = makeReadyRepo({ email: null });

    assert.equal(contextOf(start(root)), 'Git email: not set.');
  });

});
