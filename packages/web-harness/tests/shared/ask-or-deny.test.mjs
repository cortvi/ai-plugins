import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { askOrDeny } from '../../plugin/scripts/shared/hook.mjs';


describe('askOrDeny', () =>
{
  const REASON = 'the call is stopped.';
  const NOTES = {
    approve: 'Approve it only if.',
    instead: 'Tell the developer.',
  };

  // The decision `askOrDeny` prints for a session in this permission mode:
  const decide = (mode) =>
  {
    const write = mock.method(process.stdout, 'write', () => true);

    try {
      askOrDeny({ permission_mode: mode }, REASON, NOTES);
    }
    finally {
      write.mock.restore();
    }

    const [chunk] = write.mock.calls[0].arguments;

    return JSON.parse(chunk).hookSpecificOutput;
  };

  it('denies for Claude, with the note on bypass mode, when the session skips permission prompts', () =>
  {
    assert.deepEqual(decide('bypassPermissions'), {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: 'the call is stopped. It is blocked because this session skips permission prompts. Do not retry it. Tell the developer.',
    });
  });

  // `auto` and `dontAsk` ask as well: nobody (`dontAsk`) or the auto classifier (`auto`) may answer that prompt, which is outside the hook's reach:
  it('asks, with the note to the user, in any other mode', () =>
  {
    for (const mode of ['default', 'plan', 'acceptEdits', 'auto', 'dontAsk', undefined])
    {
      assert.deepEqual(decide(mode), {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: 'the call is stopped. Approve it only if.',
      }, String(mode));
    }
  });
});
