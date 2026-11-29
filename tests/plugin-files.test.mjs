import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT } from './helpers.mjs';


const INIT_FILES = join(PLUGIN_ROOT, 'skills', 'init-harness', 'files');
const FRONTMATTER_FENCE = '---';
// Claude Code's hook events (https://code.claude.com/docs/en/hooks):
const HOOK_EVENTS = new Set([
  'SessionStart', 'Setup', 'UserPromptSubmit', 'UserPromptExpansion', 'PreSkillShellCommand', 'PreToolUse', 'PermissionRequest',
  'PermissionDenied', 'PostToolUse', 'PostToolUseFailure', 'PostToolBatch', 'Notification', 'MessageDisplay', 'SubagentStart',
  'SubagentStop', 'TaskCreated', 'TaskCompleted', 'Stop', 'StopFailure', 'TeammateIdle', 'InstructionsLoaded', 'ConfigChange',
  'CwdChanged', 'DirectoryAdded', 'FileChanged', 'WorktreeCreate', 'WorktreeRemove', 'PreCompact', 'PostCompact', 'PreModelSwitch',
  'PostModelSwitch', 'Elicitation', 'ElicitationResult', 'SessionEnd',
]);
const SCRIPT_REFERENCE_PATTERN = /\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/[^\s"']+/g;
// A value that starts with one of these is not a plain YAML scalar (`[` is fine for a flow list, checked apart):
const YAML_INDICATORS = ['{', '*', '&', '!', '|', '>', '%', '@', '`'];
// Rows of the init skill's file table that merge into a project file instead of copying one from `files/`:
const MERGE_ONLY_TARGETS = new Set(['.gitignore', 'package.json']);

const readText = (...parts) => readFileSync(join(PLUGIN_ROOT, ...parts), 'utf8').replace(/\r\n/g, '\n');
const readJson = (...parts) => JSON.parse(readText(...parts));
const listFiles = (folder) => readdirSync(join(PLUGIN_ROOT, folder)).sort();

const frontmatterFiles = [
  ...listFiles('agents').filter((name) => name.endsWith('.md')).map((name) => `agents/${name}`),
  ...listFiles('skills').map((name) => `skills/${name}/SKILL.md`),
  ...listFiles('output-styles').filter((name) => name.endsWith('.md')).map((name) => `output-styles/${name}`),
];

// The problems of a frontmatter block, one message each:
const checkFrontmatter = (text) =>
{
  const lines = text.split('\n');
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === FRONTMATTER_FENCE);
  if (lines[0].trim() !== FRONTMATTER_FENCE || end === -1) return ['no frontmatter between two --- fences'];

  const problems = [];
  const keys = new Set();
  for (const line of lines.slice(1, end))
  {
    if (line.trim() === '' || /^\s/.test(line)) continue;

    const match = line.match(/^([A-Za-z][\w-]*):(?: (.*))?$/);
    if (!match)
    {
      problems.push(`not a "key: value" line: ${line}`);
      continue;
    }

    const [, key, raw = ''] = match;
    const value = raw.trim();
    keys.add(key);

    if (value.startsWith('"') || value.startsWith('\'')) continue;
    if (value.includes(': ')) problems.push(`${key}: the unquoted value contains ": ", so YAML reads it as a nested mapping`);
    if (YAML_INDICATORS.some((indicator) => value.startsWith(indicator))) problems.push(`${key}: the value starts with "${value[0]}", which YAML reads as syntax; quote it`);
    if (value.startsWith('[') && !value.endsWith(']')) problems.push(`${key}: the flow list is not closed on its line`);
  }

  for (const required of ['name', 'description'])
  {
    if (!keys.has(required)) problems.push(`no ${required}`);
  }

  return problems;
};

// Bash(x) and PowerShell(x) rules, as the x of each:
const toolArguments = (rules, tool) => new Set(rules.filter((rule) => rule.startsWith(`${tool}(`)).map((rule) => rule.slice(tool.length)));


describe('plugin files', () =>
{
  describe('frontmatter', () =>
  {
    it('finds the agents, skills and output styles to check', () =>
    {
      assert.ok(frontmatterFiles.length >= 6, frontmatterFiles.join(', '));
      assert.ok(frontmatterFiles.every((file) => existsSync(join(PLUGIN_ROOT, file))));
    });

    for (const file of frontmatterFiles)
    {
      it(`${file} has valid frontmatter`, () =>
      {
        assert.deepEqual(checkFrontmatter(readText(file)), []);
      });
    }

    it('catches an unquoted colon, a YAML indicator and a missing fence', () =>
    {
      assert.match(checkFrontmatter('---\nname: a\ndescription: Writes tests: unit and e2e.\n---\n').join('\n'), /contains ": "/);
      assert.match(checkFrontmatter('---\nname: a\ndescription: *star\n---\n').join('\n'), /starts with "\*"/);
      assert.match(checkFrontmatter('---\nname: a\ndescription: `code`\n---\n').join('\n'), /starts with "`"/);
      assert.deepEqual(checkFrontmatter('---\nname: a\ndescription: "Writes tests: unit and e2e."\n---\n'), []);
      assert.deepEqual(checkFrontmatter('---\nname: a\ndescription: b\ntools: [A, B]\n---\n'), []);
      assert.match(checkFrontmatter('---\nname: a\ndescription: b\n').join('\n'), /no frontmatter/);
      assert.match(checkFrontmatter('# Title\n').join('\n'), /no frontmatter/);
      assert.match(checkFrontmatter('---\nname: a\n---\n').join('\n'), /no description/);
    });
  });

  describe('hooks.json', () =>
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

  describe('the init-harness settings.json', () =>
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

    it('sets the output style that session-start.mjs checks for', () =>
    {
      const style = readText('scripts', 'session-start.mjs').match(/const CONDUCTOR_STYLE = '([^']+)'/)?.[1];

      assert.ok(style, 'no CONDUCTOR_STYLE in session-start.mjs');
      assert.equal(settings.outputStyle, style);
    });

    it('registers the cortvi marketplace with autoUpdate and enables the plugin', () =>
    {
      const marketplace = settings.extraKnownMarketplaces.cortvi;

      assert.deepEqual(marketplace.source, { source: 'github', repo: 'cortvi/web-agentic-harness' });
      assert.equal(marketplace.autoUpdate, true);
      assert.equal(settings.enabledPlugins['web-agentic-harness@cortvi'], true);
    });

    it('has a CLAUDE.md that says how the plugin loads and names the implementer agent', () =>
    {
      const bullet = readText('skills', 'init-harness', 'files', 'CLAUDE.md').split('\n').find((line) => line.startsWith('- Plugin:'));

      assert.ok(bullet, 'no "- Plugin:" line in the template CLAUDE.md');
      assert.ok(bullet.includes('web-agentic-harness:implementer'), bullet);
    });

    it('asks about git push and does not deny it', () =>
    {
      assert.ok(ask.includes('Bash(git push *)'));
      assert.ok(ask.includes('PowerShell(git push *)'));
      assert.deepEqual([...allow, ...deny].filter((rule) => rule.includes('git push')), []);
    });

    it('allows the built-in browser and has no Chrome DevTools rule', () =>
    {
      assert.ok(allow.includes('mcp__Claude_Browser'));
      assert.deepEqual(allow.filter((rule) => rule.startsWith('mcp__chrome-devtools')), []);
    });
  });

  describe('the init-harness file table', () =>
  {
    // The first column of each row, as the paths it names in backticks:
    const targets = readText('skills', 'init-harness', 'SKILL.md')
      .split('\n')
      .filter((line) => line.startsWith('| `'))
      .flatMap((line) => [...line.split('|')[1].matchAll(/`([^`]+)`/g)].map((match) => match[1]))
      .filter((target) => !MERGE_ONLY_TARGETS.has(target));

    it('names the files it copies', () =>
    {
      assert.ok(targets.includes('.claude/settings.json'), targets.join(', '));
      assert.ok(targets.length >= 8, targets.join(', '));
    });

    it('has every file it copies under files/', () =>
    {
      for (const target of targets) assert.ok(existsSync(join(INIT_FILES, target)), `files/${target} does not exist`);
    });
  });
});
