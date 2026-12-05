import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScript, runScriptRaw } from '../helpers.mjs';
import { SCRIPT, bare, check } from './fixtures.mjs';


describe('shell-guard failing closed', () =>
{
  it('exits 2 on input that is not JSON', () =>
  {
    assert.equal(runScriptRaw(SCRIPT, '{').status, 2);
  });

  it('exits 2 when the tool input has no command', () =>
  {
    const result = runScript(SCRIPT, { cwd: bare, tool_name: 'Bash', tool_input: {} });

    assert.equal(result.status, 2);
  });

  it('exits 2 on a command that nests shells too deeply to check', () =>
  {
    let command = 'echo x';
    for (let level = 0; level < 8; level++) command = `eval ${JSON.stringify(command)}`;

    assert.equal(check(command).status, 2);
  });
});
