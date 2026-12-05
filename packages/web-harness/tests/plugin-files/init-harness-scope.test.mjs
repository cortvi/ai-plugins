import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readText } from './fixtures.mjs';


describe('plugin files the init-harness scope', () =>
{
  const skill = readText('skills', 'init-harness', 'SKILL.md');

  it('is a plain deploy: no stack detection, lint or CI', () =>
  {
    for (const word of [/detect/i, /eslint/i, /stylelint/i, /ci\.yml/, /EXPECTED_SCRIPTS/, /protectedDatasets/, /resolutions/])
    {
      assert.doesNotMatch(skill, word);
    }
  });

  it('commits with the init-harness trailer', () =>
  {
    assert.match(skill, /trailer `Setup: init-harness`/);
  });
});
