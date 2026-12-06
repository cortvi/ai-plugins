import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readJson } from './fixtures.mjs';


describe('plugin files hooks.json registration', () =>
{
  const { hooks } = readJson('hooks', 'hooks.json');
  const scriptOf = (hook) => hook.args[0].split('/scripts/').pop();

  it('runs node in exec form, so the hooks need node on the PATH of the environment Claude Code starts from', () =>
  {
    const commandHooks = Object.values(hooks).flat().flatMap((group) => group.hooks);

    assert.ok(commandHooks.length > 0);
    for (const hook of commandHooks) assert.equal(hook.command, 'node', scriptOf(hook));
  });

  it('guards every Bash and PowerShell call with both guards, and fails closed', () =>
  {
    assert.equal(hooks.PreToolUse.length, 2);

    const [group] = hooks.PreToolUse;

    assert.equal(group.matcher, 'Bash|PowerShell');
    assert.deepEqual(group.hooks.map(scriptOf), ['shell-guard/index.mjs', 'cms-guard/index.mjs']);
    for (const hook of group.hooks) assert.equal(hook.onFailure, 'block', scriptOf(hook));
  });

  it('gates every Edit, Write and NotebookEdit call with the kickoff gate, and fails closed', () =>
  {
    const group = hooks.PreToolUse[1];

    assert.equal(group.matcher, 'Edit|Write|NotebookEdit');
    assert.deepEqual(group.hooks.map(scriptOf), ['kickoff-gate/index.mjs']);
    for (const hook of group.hooks) assert.equal(hook.onFailure, 'block', scriptOf(hook));
  });

  it('gives the guards 10 seconds and the session start 30', () =>
  {
    for (const hook of hooks.PreToolUse.flatMap((group) => group.hooks)) assert.equal(hook.timeout, 10, scriptOf(hook));

    assert.equal(hooks.SessionStart.length, 1);
    assert.deepEqual(hooks.SessionStart[0].hooks.map(scriptOf), ['session-start/index.mjs']);
    assert.equal(hooks.SessionStart[0].hooks[0].timeout, 30);
  });
});
