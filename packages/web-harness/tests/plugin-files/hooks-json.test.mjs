import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from '../helpers.mjs';
import { readJson } from './fixtures.mjs';


// Claude Code's hook events (https://code.claude.com/docs/en/hooks):
const HOOK_EVENTS = new Set([
  'SessionStart', 'Setup', 'UserPromptSubmit', 'UserPromptExpansion', 'PreSkillShellCommand', 'PreToolUse', 'PermissionRequest',
  'PermissionDenied', 'PostToolUse', 'PostToolUseFailure', 'PostToolBatch', 'Notification', 'MessageDisplay', 'SubagentStart',
  'SubagentStop', 'TaskCreated', 'TaskCompleted', 'Stop', 'StopFailure', 'TeammateIdle', 'InstructionsLoaded', 'ConfigChange',
  'CwdChanged', 'DirectoryAdded', 'FileChanged', 'WorktreeCreate', 'WorktreeRemove', 'PreCompact', 'PostCompact', 'PreModelSwitch',
  'PostModelSwitch', 'Elicitation', 'ElicitationResult', 'SessionEnd',
]);
const SCRIPT_REFERENCE_PATTERN = /\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/[^\s"']+/g;


describe('plugin files hooks.json', () =>
{
  const { hooks } = readJson('hooks', 'hooks.json');

  it('has only known events', () =>
  {
    assert.ok(Object.keys(hooks).length > 0);
    assert.deepEqual(Object.keys(hooks).filter((event) => !HOOK_EVENTS.has(event)), []);
  });

  it('points every command hook at a script under ${CLAUDE_PLUGIN_ROOT}/scripts/ that exists', () =>
  {
    const commandHooks = Object.values(hooks).flat().flatMap((group) => group.hooks).filter((hook) => hook.type === 'command');
    assert.ok(commandHooks.length > 0);

    for (const hook of commandHooks)
    {
      const references = [hook.command, ...hook.args ?? []].flatMap((text) => text.match(SCRIPT_REFERENCE_PATTERN) ?? []);
      assert.ok(references.length > 0, `${hook.command} names no script under \${CLAUDE_PLUGIN_ROOT}/scripts/`);

      for (const reference of references)
      {
        assert.ok(existsSync(join(PLUGIN_ROOT, reference.replace('${CLAUDE_PLUGIN_ROOT}/', ''))), `${reference} does not exist`);
      }
    }
  });
});
