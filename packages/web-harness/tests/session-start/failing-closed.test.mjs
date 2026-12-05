import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScriptRaw } from '../helpers.mjs';
import { SCRIPT, start } from './fixtures.mjs';


describe('session-start failing closed', () =>
{
  it('exits 2 on input that is not JSON', () =>
  {
    assert.equal(runScriptRaw(SCRIPT, 'nope').status, 2);
  });
});
