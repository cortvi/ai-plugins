import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { makeFolder, makeRepo, runScript, runScriptRaw, writeFile } from './helpers.mjs';


const STYLE = 'web-agentic-harness:Conductor';
const UNINITIALISED_MESSAGE = 'Harness not initialised: run /web-agentic-harness:init-harness';
const STYLE_NOTE = /Conductor is not the active output style/;
const WRITE_MARKER = 'import { writeFileSync } from \'node:fs\';\nwriteFileSync(\'MARKER\', process.cwd());\nconsole.log(\'SCRIPT-OUTPUT\');\n';

const start = (cwd, env = {}) => runScript('session-start.mjs', {
  cwd,
  hook_event_name: 'SessionStart',
  source: 'startup',
}, env);

const contextOf = (result) =>
{
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.output.hookSpecificOutput.hookEventName, 'SessionStart');

  return result.output.hookSpecificOutput.additionalContext;
};

const setStyle = (root, file, value) => writeFile(join(root, '.claude', file), JSON.stringify({ outputStyle: value }));

// A project with Conductor active and both scripts in place:
const makeReadyRepo = (options) =>
{
  const root = makeRepo(options);
  setStyle(root, 'settings.json', STYLE);
  writeFile(join(root, '.project', 'scripts', 'status.mjs'), WRITE_MARKER.replace('MARKER', 'ran-status.txt'));
  writeFile(join(root, '.project', 'scripts', 'coverage.mjs'), WRITE_MARKER.replace('MARKER', 'ran-coverage.txt'));

  return root;
};


describe('session-start', () =>
{
  describe('in an initialised project', () =>
  {
    it('injects the git email and nothing else when all is in place', () =>
    {
      const root = makeReadyRepo({ email: 'lead@example.com' });

      assert.equal(contextOf(start(root)), 'Git email: lead@example.com.');
    });

    it('says when the git email is not set', () =>
    {
      const root = makeReadyRepo({ email: null });

      assert.equal(contextOf(start(root)), 'Git email: not set.');
    });

    it('works from a subfolder of the repo, which does not load the root\'s shared settings', () =>
    {
      const root = makeReadyRepo();
      const folder = join(root, 'apps', 'web');
      writeFile(join(folder, 'a.txt'), 'x');
      const context = contextOf(start(folder));

      assert.ok(context.startsWith('Git email: dev@example.com.'));
      assert.match(context, STYLE_NOTE);
      assert.ok(existsSync(join(root, 'ran-status.txt')));
    });

    it('does not inject Conductor, a plan list or a size-cap message', () =>
    {
      const context = contextOf(start(makeReadyRepo()));

      assert.doesNotMatch(context, /Conductor|plan|failed to load/i);
    });
  });

  describe('the scripts', () =>
  {
    it('runs both from the project root and does not inject their output', () =>
    {
      const root = makeReadyRepo();
      const context = contextOf(start(join(root, '.project')));

      assert.ok(existsSync(join(root, 'ran-status.txt')));
      assert.ok(existsSync(join(root, 'ran-coverage.txt')));
      assert.doesNotMatch(context, /SCRIPT-OUTPUT|not regenerated/);
    });

    it('does not fail the session when one fails, runs the other, and mentions it', () =>
    {
      const root = makeReadyRepo();
      writeFile(join(root, '.project', 'scripts', 'status.mjs'), 'console.error(\'boom in status\');\nprocess.exit(1);\n');
      const context = contextOf(start(root));

      assert.match(context, /status\.md was not regenerated: .*status\.mjs failed \(boom in status\)/);
      assert.doesNotMatch(context, /coverage\.md was not regenerated/);
      assert.ok(existsSync(join(root, 'ran-coverage.txt')));
    });

    it('runs them at the same time', () =>
    {
      // Each waits for the other to start, so one after the other fails (and a script that waits too long exits 1):
      const waitForOther = (own, other) => [
        'import { existsSync, writeFileSync } from \'node:fs\';',
        `writeFileSync('${own}', '');`,
        'const end = Date.now() + 8000;',
        `while (!existsSync('${other}') && Date.now() < end) await new Promise((resolve) => setTimeout(resolve, 20));`,
        `if (!existsSync('${other}')) { console.error('the other script never started'); process.exit(1); }`,
      ].join('\n');
      const root = makeReadyRepo();
      writeFile(join(root, '.project', 'scripts', 'status.mjs'), waitForOther('status-started.txt', 'coverage-started.txt'));
      writeFile(join(root, '.project', 'scripts', 'coverage.mjs'), waitForOther('coverage-started.txt', 'status-started.txt'));

      assert.doesNotMatch(contextOf(start(root)), /not regenerated/);
    });

    it('mentions each script that is missing', () =>
    {
      const root = makeRepo();
      setStyle(root, 'settings.json', STYLE);
      const context = contextOf(start(root));

      assert.match(context, /status\.md was not regenerated: .*status\.mjs is missing/);
      assert.match(context, /coverage\.md was not regenerated: .*coverage\.mjs is missing/);
    });
  });

  describe('the output style', () =>
  {
    it('adds a note when no settings file exists', () =>
    {
      assert.match(contextOf(start(makeRepo())), STYLE_NOTE);
    });

    it('adds a note when the style is another one', () =>
    {
      const root = makeReadyRepo();
      setStyle(root, 'settings.json', 'Explanatory');

      assert.match(contextOf(start(root)), STYLE_NOTE);
    });

    it('adds a note when the settings file is not valid JSON, or has no outputStyle', () =>
    {
      const root = makeReadyRepo();
      writeFile(join(root, '.claude', 'settings.json'), '{ nope');
      assert.match(contextOf(start(root)), STYLE_NOTE);

      writeFile(join(root, '.claude', 'settings.json'), '{ "permissions": {} }');
      assert.match(contextOf(start(root)), STYLE_NOTE);
    });

    it('reads settings files that start with a byte order mark, as PowerShell 5.1 writes them', () =>
    {
      const withBom = (value) => `﻿${JSON.stringify({ outputStyle: value })}`;
      const root = makeRepo();
      writeFile(join(root, '.claude', 'settings.json'), withBom(STYLE));
      assert.doesNotMatch(contextOf(start(root)), STYLE_NOTE);

      writeFile(join(root, '.claude', 'settings.local.json'), withBom('Explanatory'));
      assert.match(contextOf(start(root)), STYLE_NOTE);

      writeFile(join(root, '.claude', 'settings.local.json'), withBom(STYLE));
      writeFile(join(root, '.claude', 'settings.json'), withBom('Explanatory'));
      assert.doesNotMatch(contextOf(start(root)), STYLE_NOTE);

      const configDir = makeFolder();
      writeFile(join(configDir, 'settings.json'), withBom(STYLE));
      assert.doesNotMatch(contextOf(start(makeRepo(), { CLAUDE_CONFIG_DIR: configDir })), STYLE_NOTE);
    });

    it('reads the style from settings.local.json alone', () =>
    {
      const root = makeRepo();
      setStyle(root, 'settings.local.json', STYLE);

      assert.doesNotMatch(contextOf(start(root)), STYLE_NOTE);
    });

    it('lets settings.local.json win over settings.json', () =>
    {
      const root = makeReadyRepo();
      setStyle(root, 'settings.local.json', 'Explanatory');
      assert.match(contextOf(start(root)), STYLE_NOTE);

      setStyle(root, 'settings.json', 'Explanatory');
      setStyle(root, 'settings.local.json', STYLE);
      assert.doesNotMatch(contextOf(start(root)), STYLE_NOTE);
    });

    it('falls back to settings.json when the local file sets no style', () =>
    {
      const root = makeReadyRepo();
      writeFile(join(root, '.claude', 'settings.local.json'), '{ "permissions": {} }');

      assert.doesNotMatch(contextOf(start(root)), STYLE_NOTE);
    });

    describe('when Claude Code starts in a subfolder', () =>
    {
      // The local file is read at the repo root, except on Windows:
      const isWindows = process.platform === 'win32';

      it('reads the shared settings from the launch folder, not the repo root', () =>
      {
        const root = makeRepo();
        const folder = join(root, 'apps', 'web');
        setStyle(root, 'settings.json', STYLE);
        writeFile(join(folder, 'a.txt'), 'x');
        assert.match(contextOf(start(folder)), STYLE_NOTE);

        setStyle(folder, 'settings.json', STYLE);
        assert.doesNotMatch(contextOf(start(folder)), STYLE_NOTE);
      });

      it('reads the local settings from the repo root', { skip: isWindows }, () =>
      {
        const root = makeRepo();
        const folder = join(root, 'apps', 'web');
        writeFile(join(folder, 'a.txt'), 'x');
        setStyle(root, 'settings.local.json', STYLE);

        assert.doesNotMatch(contextOf(start(folder)), STYLE_NOTE);
      });

      it('still reads a local file in the launch folder, and the root one wins', { skip: isWindows }, () =>
      {
        const root = makeRepo();
        const folder = join(root, 'apps', 'web');
        setStyle(folder, 'settings.local.json', STYLE);
        assert.doesNotMatch(contextOf(start(folder)), STYLE_NOTE);

        setStyle(root, 'settings.local.json', 'Explanatory');
        assert.match(contextOf(start(folder)), STYLE_NOTE);
      });

      it('reads the local file from the launch folder alone on Windows', { skip: !isWindows }, () =>
      {
        const root = makeRepo();
        const folder = join(root, 'apps', 'web');
        writeFile(join(folder, 'a.txt'), 'x');
        setStyle(root, 'settings.local.json', STYLE);
        assert.match(contextOf(start(folder)), STYLE_NOTE);

        setStyle(folder, 'settings.local.json', STYLE);
        assert.doesNotMatch(contextOf(start(folder)), STYLE_NOTE);
      });
    });

    describe('the user settings', () =>
    {
      const makeHome = (value) =>
      {
        const home = makeFolder();
        writeFile(join(home, '.claude', 'settings.json'), JSON.stringify({ outputStyle: value }));

        return {
          HOME: home,
          USERPROFILE: home,
        };
      };

      it('count when the project sets no style', () =>
      {
        const root = makeRepo();

        assert.doesNotMatch(contextOf(start(root, makeHome(STYLE))), STYLE_NOTE);
        assert.match(contextOf(start(root, makeHome('Explanatory'))), STYLE_NOTE);
      });

      it('lose to the shared settings, which lose to the local ones', () =>
      {
        const root = makeRepo();
        setStyle(root, 'settings.json', STYLE);
        assert.doesNotMatch(contextOf(start(root, makeHome('Explanatory'))), STYLE_NOTE);

        setStyle(root, 'settings.local.json', 'Explanatory');
        assert.match(contextOf(start(root, makeHome(STYLE))), STYLE_NOTE);
      });

      it('are read from CLAUDE_CONFIG_DIR when it is set', () =>
      {
        const root = makeRepo();
        const configDir = makeFolder();
        writeFile(join(configDir, 'settings.json'), JSON.stringify({ outputStyle: STYLE }));

        assert.doesNotMatch(contextOf(start(root, { CLAUDE_CONFIG_DIR: configDir })), STYLE_NOTE);
      });
    });
  });

  describe('when the harness is not initialised', () =>
  {
    it('injects the init message, and the style note, when the repo has no .project/', () =>
    {
      const context = contextOf(start(makeRepo({ hasProject: false })));

      assert.ok(context.startsWith(UNINITIALISED_MESSAGE));
      assert.match(context, STYLE_NOTE);
    });

    it('injects only the init message when the style is set', () =>
    {
      const root = makeRepo({ hasProject: false });
      setStyle(root, 'settings.json', STYLE);

      assert.equal(contextOf(start(root)), UNINITIALISED_MESSAGE);
    });

    it('injects the init message outside a git repo', () =>
    {
      assert.ok(contextOf(start(makeFolder())).startsWith(UNINITIALISED_MESSAGE));
    });

    it('does not inject the email or notes about the scripts', () =>
    {
      const context = contextOf(start(makeRepo({ hasProject: false })));

      assert.doesNotMatch(context, /Git email|not regenerated/);
    });
  });

  describe('failing closed', () =>
  {
    it('exits 2 on input that is not JSON', () =>
    {
      assert.equal(runScriptRaw('session-start.mjs', 'nope').status, 2);
    });
  });
});
