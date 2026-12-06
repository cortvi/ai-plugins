import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeFolder, runScript } from '../helpers.mjs';
import { SCRIPT } from './fixtures.mjs';


describe('kickoff-gate failing closed', () =>
{
  it('exits 2 when the tool input has no file path', () =>
  {
    const cwd = makeFolder();

    for (const toolInput of [{}, { file_path: '' }, { file_path: 42 }])
    {
      const result = runScript(SCRIPT, {
        cwd,
        tool_name: 'Write',
        tool_input: toolInput,
      });

      assert.equal(result.status, 2, JSON.stringify(toolInput));
    }
  });
});
