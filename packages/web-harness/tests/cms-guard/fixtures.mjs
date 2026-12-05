import assert from 'node:assert/strict';
import { decisionOf, makeRepo, reasonOf, runScript } from '../helpers.mjs';


export const SCRIPT = 'cms-guard/index.mjs';
export const root = makeRepo();

export const check = (root, command, tool = 'Bash', mode = undefined) => runScript(SCRIPT, {
  cwd: root,
  hook_event_name: 'PreToolUse',
  tool_name: tool,
  tool_input: { command },
  permission_mode: mode,
});

export const assertAsks = (root, commands, pattern = /lead developer authorized/, tool = 'Bash') =>
{
  for (const command of commands)
  {
    const result = check(root, command, tool);

    assert.equal(result.status, 0, command);
    assert.equal(decisionOf(result), 'ask', command);
    assert.match(reasonOf(result), pattern, command);
  }
};

export const assertAllowed = (root, commands, tool = 'Bash') =>
{
  for (const command of commands)
  {
    const result = check(root, command, tool);

    assert.equal(result.status, 0, command);
    assert.equal(decisionOf(result), null, `${command} -> ${reasonOf(result)}`);
  }
};
