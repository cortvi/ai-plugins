import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readJson, readText } from './fixtures.mjs';


// Bash(x) and PowerShell(x) rules, as the x of each:
const toolArguments = (rules, tool) => new Set(rules.filter((rule) => rule.startsWith(`${tool}(`)).map((rule) => rule.slice(tool.length)));


describe('plugin files the init-harness settings.json', () =>
{
  const settings = readJson('skills', 'init-harness', 'files', '.claude', 'settings.json');
  const { allow, ask, deny } = settings.permissions;

  it('gives every Bash rule its PowerShell twin, and the other way round', () =>
  {
    for (const [name, rules] of Object.entries({ allow, ask, deny }))
    {
      assert.deepEqual([...toolArguments(rules, 'Bash')].sort(), [...toolArguments(rules, 'PowerShell')].sort(), `the ${name} rules`);
    }
  });

  it('sets the output style that session-start checks for', () =>
  {
    const style = readText('scripts', 'session-start', 'output-style.mjs').match(/const CONDUCTOR_STYLE = '([^']+)'/)?.[1];

    assert.ok(style, 'no CONDUCTOR_STYLE in session-start/output-style.mjs');
    assert.equal(settings.outputStyle, style);
  });

  it('sets no plugin keys: the plugin loads from the in-repo copy', () =>
  {
    assert.equal('extraKnownMarketplaces' in settings, false);
    assert.equal('enabledPlugins' in settings, false);
  });

  it('asks about git push and does not deny it', () =>
  {
    assert.ok(ask.includes('Bash(git push *)'));
    assert.ok(ask.includes('PowerShell(git push *)'));
    assert.deepEqual([...allow, ...deny].filter((rule) => rule.includes('git push')), []);
  });

  it('asks about gh pr ready as it does about gh pr create, and allows gh pr view', () =>
  {
    for (const tool of ['Bash', 'PowerShell'])
    {
      assert.ok(ask.includes(`${tool}(gh pr create *)`));
      assert.ok(ask.includes(`${tool}(gh pr ready *)`));
      assert.ok(allow.includes(`${tool}(gh pr view *)`));
    }
    assert.deepEqual([...allow, ...deny].filter((rule) => rule.includes('gh pr create') || rule.includes('gh pr ready')), []);
  });

  it('allows the built-in browser and has no Chrome DevTools rule', () =>
  {
    assert.ok(allow.includes('mcp__Claude_Browser'));
    assert.deepEqual(allow.filter((rule) => rule.startsWith('mcp__chrome-devtools')), []);
  });
});
