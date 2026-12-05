import assert from 'node:assert/strict';
import { join } from 'node:path';
import { makeRepo, runScript, writeFile } from '../helpers.mjs';


export const SCRIPT = 'session-start/index.mjs';

export const STYLE = 'web-harness:Conductor';
export const UNINITIALISED_MESSAGE = 'Harness not initialised: run /web-harness:init-harness';
export const STYLE_NOTE = /Conductor is not the active output style/;
const WRITE_MARKER = 'import { writeFileSync } from \'node:fs\';\nwriteFileSync(\'MARKER\', process.cwd());\nconsole.log(\'SCRIPT-OUTPUT\');\n';

export const start = (cwd, env = {}) => runScript(SCRIPT, {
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

// A project with Conductor active and both scripts in place:
export const makeReadyRepo = (options) =>
{
  const root = makeRepo(options);
  setStyle(root, 'settings.json', STYLE);
  writeFile(join(root, '.project', 'scripts', 'status', 'index.mjs'), WRITE_MARKER.replace('MARKER', 'ran-status.txt'));
  writeFile(join(root, '.project', 'scripts', 'coverage', 'index.mjs'), WRITE_MARKER.replace('MARKER', 'ran-coverage.txt'));

  return root;
};
