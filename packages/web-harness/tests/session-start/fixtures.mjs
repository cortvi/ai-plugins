import assert from 'node:assert/strict';
import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { PLUGIN_ROOT, makeFolder, makeRepo, runScript, writeFile } from '../helpers.mjs';


export const SCRIPT = 'session-start/index.mjs';

export const STYLE = 'web-harness:Conductor';
export const UNINITIALISED_MESSAGE = 'Harness not initialised: run /web-harness:init-harness';
export const STYLE_NOTE = /Conductor is not the active output style/;
const WRITE_MARKER = 'import { writeFileSync } from \'node:fs\';\nwriteFileSync(\'MARKER\', process.cwd());\nconsole.log(\'SCRIPT-OUTPUT\');\n';

// What the hook needs of the plugin's `scripts/` folder; the status and coverage scripts are the test's own:
const HOOK_FOLDERS = ['session-start', 'shared'];
const NO_OP = '';

// A copy of the plugin's hook whose status and coverage scripts are the given sources, so a test controls what the hook runs.
// Gives the path of the copy's hook, to pass to `start`:
export const makeHookWith = ({ status, coverage }) =>
{
  const folder = join(makeFolder(), 'scripts');
  for (const name of HOOK_FOLDERS) cpSync(join(PLUGIN_ROOT, 'scripts', name), join(folder, name), { recursive: true });
  writeFile(join(folder, 'status', 'index.mjs'), status);
  writeFile(join(folder, 'coverage', 'index.mjs'), coverage);

  return join(folder, 'session-start', 'index.mjs');
};

// The hook `start` runs by default: one copy with scripts that do nothing, built when the first test needs it. A test
// of the real scripts passes `SCRIPT`:
let stubHook = null;
const getStubHook = () => (stubHook ??= makeHookWith({
  status: NO_OP,
  coverage: NO_OP,
}));

export const start = (cwd, env = {}, script = getStubHook()) => runScript(script, {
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
