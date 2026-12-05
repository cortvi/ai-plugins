import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScript, runScriptRaw } from '../helpers.mjs';
import { SCRIPT, root } from './fixtures.mjs';


describe('cms-guard failing closed', () =>
{
  it('exits 2 on input that is not JSON', () =>
  {
    assert.equal(runScriptRaw(SCRIPT, '').status, 2);
  });

  it('exits 2 when the tool input has no command', () =>
  {
    const result = runScript(SCRIPT, { cwd: root, tool_name: 'Bash', tool_input: {} });

    assert.equal(result.status, 2);
  });
});
