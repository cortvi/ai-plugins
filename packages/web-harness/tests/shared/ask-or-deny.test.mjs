import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { askOrDeny } from '../../plugin/scripts/shared/hook.mjs';


describe('askOrDeny', () =>
{
  const MESSAGES = {
    ask: 'the prompt text',
    deny: 'the text for Claude',
  };

  // The decision `askOrDeny` prints for a session in this permission mode:
  const decide = (mode) =>
  {
    const write = mock.method(process.stdout, 'write', () => true);

    try {
      askOrDeny({ permission_mode: mode }, MESSAGES);
    }
    finally {
      write.mock.restore();
    }

    const [chunk] = write.mock.calls[0].arguments;

    return JSON.parse(chunk).hookSpecificOutput;
  };

  it('denies with the deny message when the session skips permission prompts', () =>
  {
    assert.deepEqual(decide('bypassPermissions'), {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: MESSAGES.deny,
    });
  });

  // `auto` and `dontAsk` ask as well: nobody (`dontAsk`) or the auto classifier (`auto`) may answer that prompt, which is outside the hook's reach:
  it('asks with the ask message in any other mode', () =>
  {
    for (const mode of ['default', 'plan', 'acceptEdits', 'auto', 'dontAsk', undefined])
    {
      assert.deepEqual(decide(mode), {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: MESSAGES.ask,
      }, String(mode));
    }
  });
});
