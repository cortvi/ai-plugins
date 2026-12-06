import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runScript, runScriptRaw } from '../helpers.mjs';
import { SCRIPT, makeProject } from './fixtures.mjs';


describe('kickoff-gate failing closed', () =>
{
  const root = makeProject();

  it('exits 2 on input that is not JSON', () =>
  {
    assert.equal(runScriptRaw(SCRIPT, '').status, 2);
  });

  it('exits 2 when the tool input has no file path', () =>
  {
    for (const toolInput of [{}, { file_path: '' }, { file_path: 42 }])
    {
      const result = runScript(SCRIPT, {
        cwd: root,
        tool_name: 'Write',
        tool_input: toolInput,
      });

      assert.equal(result.status, 2, JSON.stringify(toolInput));
    }
  });
});
