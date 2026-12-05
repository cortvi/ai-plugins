import assert from 'node:assert/strict';
import { cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { PLUGIN_ROOT, makeFolder, makeRepo, runScript, writeFile } from '../helpers.mjs';


export const SCRIPT = 'session-start/index.mjs';

export const STYLE = 'web-harness:Conductor';
export const UNINITIALISED_MESSAGE = 'Harness not initialised: run /web-harness:init-harness';
export const STYLE_NOTE = /Conductor is not the active output style/;
const WRITE_MARKER = 'import { writeFileSync } from \'node:fs\';\nwriteFileSync(\'MARKER\', process.cwd());\nconsole.log(\'SCRIPT-OUTPUT\');\n';

export const start = (cwd, env = {}, script = SCRIPT) => runScript(script, {
  cwd,
  hook_event_name: 'SessionStart',
  source: 'startup',
}, env);

export const contextOf = (result) =>
{
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.output.hookSpecificOutput.hookEventName, 'SessionStart');

  return result.output.hookSpecificOutput.additionalContext;
};

export const setStyle = (root, file, value) => writeFile(join(root, '.claude', file), JSON.stringify({ outputStyle: value }));

// A project with Conductor active:
export const makeReadyRepo = (options) =>
{
  const root = makeRepo(options);
  setStyle(root, 'settings.json', STYLE);

  return root;
};

// A script that records the folder it ran in, as `<name>-ran.txt` in it, and prints something the hook must not inject:
export const markerScript = (name) => WRITE_MARKER.replace('MARKER', `${name}-ran.txt`);

// A copy of the plugin's `scripts/` folder whose status and coverage scripts are the given sources (a name without one is
// removed), so a test controls what the hook runs. Gives the path of the copy's hook, to pass to `start`:
export const makeHookWith = (sources) =>
{
  const folder = join(makeFolder(), 'scripts');
  cpSync(join(PLUGIN_ROOT, 'scripts'), folder, { recursive: true });
  for (const name of ['status', 'coverage'])
  {
    const path = join(folder, name, 'index.mjs');
    if (sources[name] === undefined) rmSync(path);
    else writeFile(path, sources[name]);
  }

  return join(folder, 'session-start', 'index.mjs');
};
