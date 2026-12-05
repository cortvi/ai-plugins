import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decisionOf, reasonOf } from '../helpers.mjs';
import { check, root } from './fixtures.mjs';


describe('cms-guard bypassPermissions', () =>
{
  const commands = [
    ['a protected write', 'sanity datasets delete production', /protected "production"/],
    ['a write that names no dataset', 'sanity documents create doc.json', /without naming a dataset/],
    ['environments:promote', 'datocms environments:promote sandbox-1', /makes an environment the primary one/],
  ];

  it('denies what it asks about otherwise, with a reason written for Claude', () =>
  {
    for (const [label, command, pattern] of commands)
    {
      const result = check(root, command, 'Bash', 'bypassPermissions');

      assert.equal(result.status, 0, label);
      assert.equal(decisionOf(result), 'deny', label);
      assert.match(reasonOf(result), pattern, label);
      assert.match(reasonOf(result), /skips permission prompts.*the developer.*runs the command themselves/, label);
      assert.doesNotMatch(reasonOf(result), /Approve only/, label);
    }
  });

  it('still asks in the other modes and when the mode is missing', () =>
  {
    for (const mode of ['default', 'plan', 'acceptEdits', undefined])
    {
      assert.equal(decisionOf(check(root, commands[0][1], 'Bash', mode)), 'ask', String(mode));
    }
  });

  // Pinned as they are today. The hook only knows `bypassPermissions`: in `auto` and `dontAsk` it asks like in any other mode,
  // and nobody (`dontAsk`) or the auto classifier (`auto`) may answer that prompt, which is outside the hook's reach:
  it('asks in auto and dontAsk as well, and does not deny', () =>
  {
    for (const [label, command, pattern] of commands)
    {
      for (const mode of ['auto', 'dontAsk'])
      {
        const result = check(root, command, 'Bash', mode);

        assert.equal(result.status, 0, `${label} (${mode})`);
        assert.equal(decisionOf(result), 'ask', `${label} (${mode})`);
        assert.match(reasonOf(result), pattern, `${label} (${mode})`);
        assert.match(reasonOf(result), /Approve only if the lead developer authorized this write/, `${label} (${mode})`);
      }
    }
  });

  it('allows what is not protected in every mode', () =>
  {
    for (const mode of ['bypassPermissions', 'auto', 'dontAsk'])
    {
      const result = check(root, 'sanity datasets delete staging', 'Bash', mode);

      assert.equal(result.status, 0, mode);
      assert.equal(decisionOf(result), null, `${mode} -> ${reasonOf(result)}`);
    }
  });
});
