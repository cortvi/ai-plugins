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
// An emoji with its variation selector, if it has one (`↪` is one too):
const EMOJI_PATTERN = /\p{Extended_Pictographic}️?/gu;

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

  describe('hooks.json registration', () =>
  {
    const { hooks } = readJson('hooks', 'hooks.json');
    const scriptOf = (hook) => hook.args[0].split('/').pop();

    it('runs node in exec form, so the hooks need node on the PATH of the environment Claude Code starts from', () =>
    {
      const commandHooks = Object.values(hooks).flat().flatMap((group) => group.hooks);

      assert.ok(commandHooks.length > 0);
      for (const hook of commandHooks) assert.equal(hook.command, 'node', scriptOf(hook));
    });

    it('guards every Bash and PowerShell call with both guards, and fails closed', () =>
    {
      assert.equal(hooks.PreToolUse.length, 1);

      const [group] = hooks.PreToolUse;

      assert.equal(group.matcher, 'Bash|PowerShell');
      assert.deepEqual(group.hooks.map(scriptOf), ['shell-guard.mjs', 'cms-guard.mjs']);
      for (const hook of group.hooks) assert.equal(hook.onFailure, 'block', scriptOf(hook));
    });

    it('gives the guards 10 seconds and the session start 30', () =>
    {
      for (const hook of hooks.PreToolUse[0].hooks) assert.equal(hook.timeout, 10, scriptOf(hook));

      assert.equal(hooks.SessionStart.length, 1);
      assert.deepEqual(hooks.SessionStart[0].hooks.map(scriptOf), ['session-start.mjs']);
      assert.equal(hooks.SessionStart[0].hooks[0].timeout, 30);
    });
  });

  describe('the init-harness config.json', () =>
  {
    it('protects production and main, the default of cms-guard.mjs', () =>
    {
      assert.deepEqual(readJson('skills', 'init-harness', 'files', '.project', 'config.json').protectedDatasets, ['production', 'main']);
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

    it('allows the built-in browser and has no Chrome DevTools rule', () =>
    {
      assert.ok(allow.includes('mcp__Claude_Browser'));
      assert.deepEqual(allow.filter((rule) => rule.startsWith('mcp__chrome-devtools')), []);
    });
  });

  describe('the init-harness CLAUDE.md', () =>
  {
    const template = readText('skills', 'init-harness', 'files', 'CLAUDE.md');
    const lines = template.split('\n');
    // The bullets under `## Process`:
    const processStart = lines.indexOf('## Process') + 1;
    const processEnd = lines.findIndex((line, index) => index > processStart && line.startsWith('## '));
    const bullets = lines.slice(processStart, processEnd).filter((line) => line.startsWith('- '));

    it('does not say how the plugin loads: a project that reads it has the plugin', () =>
    {
      assert.equal(lines.some((line) => line.startsWith('- Plugin:')), false);
      assert.doesNotMatch(template, /trust/i);
    });

    it('indexes the harness files and the README under Process, and has no README section index', () =>
    {
      const expected = [
        '.project/config.json', 'web-harness:Conductor', '`implementer`, `tester`, `web-tester`, `reviewer`', '.project/status.md',
        '.project/coverage.md', '.project/decisions/', '.project/questions/', '.project/assumptions/', 'emoji.md',
        'Run, build, deploy, env vars', 'Branches, commits, PRs, CI: README',
      ];

      assert.equal(bullets.length, 8, bullets.join('\n'));
      for (const fragment of expected) assert.ok(bullets.some((bullet) => bullet.includes(fragment)), `no Process bullet with "${fragment}"`);
      assert.equal(lines.some((line) => line.startsWith('## Project (README')), false);
    });

    it('names workers that exist', () =>
    {
      const workers = [...bullets.find((bullet) => bullet.startsWith('- Workers:')).matchAll(/`([\w-]+)`/g)].map((match) => match[1]);

      assert.ok(workers.length > 0);
      for (const worker of workers.filter((name) => name !== 'web-harness')) assert.ok(existsSync(join(PLUGIN_ROOT, 'agents', `${worker}.md`)), worker);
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

  describe('emoji.md', () =>
  {
    // The first column of each table row, past the header:
    const listed = readText('emoji.md').split('\n').filter((line) => line.startsWith('| ')).slice(1).map((line) => line.split('|')[1].trim());
    const sources = [
      ...['status.mjs', 'coverage.mjs'].map((name) => readText('skills', 'init-harness', 'files', '.project', 'scripts', name)),
      readText('output-styles', 'conductor.md'),
    ];
    const used = sources.flatMap((text) => text.match(EMOJI_PATTERN) ?? []);

    it('lists each emoji once', () =>
    {
      assert.deepEqual(listed, [...new Set(listed)]);
    });

    it('lists every emoji the status and coverage scripts and the conductor style use, and no other', () =>
    {
      assert.deepEqual([...listed].sort(), [...new Set(used)].sort());
    });

    it('is named by the template CLAUDE.md', () =>
    {
      assert.ok(readText('skills', 'init-harness', 'files', 'CLAUDE.md').includes('`.claude/skills/web-harness/emoji.md`'));
    });
  });
});
