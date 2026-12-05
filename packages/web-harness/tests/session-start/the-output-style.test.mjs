import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { makeFolder, makeRepo, writeFile } from '../helpers.mjs';
import { STYLE, STYLE_NOTE, contextOf, makeReadyRepo, setStyle, start } from './fixtures.mjs';


describe('session-start the output style', () =>
{
  it('adds a note when no settings file exists', () =>
  {
    assert.match(contextOf(start(makeRepo())), STYLE_NOTE);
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

    const configDir = makeFolder();
    writeFile(join(configDir, 'settings.json'), withBom(STYLE));
    assert.doesNotMatch(contextOf(start(makeRepo(), { CLAUDE_CONFIG_DIR: configDir })), STYLE_NOTE);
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
