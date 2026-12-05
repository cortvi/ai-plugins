import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';


// Both scripts run at once, so the hook (30 s) waits for the slower one:
const SCRIPT_TIMEOUT_MS = 20000;
// Each is the folder `scripts/<name>/` of the plugin and writes `<name>.md` in the project:
const SCRIPT_NAMES = ['status', 'coverage'];
// The scripts folder of the plugin, from this file (`scripts/session-start/`):
const SCRIPTS_DIR = fileURLToPath(new URL('..', import.meta.url));


const execFileAsync = promisify(execFile);


// Runs a generated-file script from the plugin in the project root and returns a note for the injected text when it
// can't: its output is ignored.
const runScript = async (root, name) =>
{
  const script = `scripts/${name}/index.mjs`;
  const generated = `${name}.md`;
  const path = `${SCRIPTS_DIR}${name}/index.mjs`;
  if (!existsSync(path)) return `${generated} was not regenerated: ${script} is missing.`;

  try {
    await execFileAsync(process.execPath, [path], {
      cwd: root,
      encoding: 'utf8',
      timeout: SCRIPT_TIMEOUT_MS,
      windowsHide: true,
    });
  }
  catch (error) {
    const detail = String(error.stderr ?? '').trim().split('\n')[0] || (error.killed ? 'timed out' : error.message.split('\n')[0]);

    return `${generated} was not regenerated: ${script} failed (${detail}). Tell the developer.`;
  }

  return '';
};


/**
 * Regenerates the files of the plugin's scripts in the project, all at once.
 * @param {string} root The project root.
 * @returns {Promise<string[]>} A note for each script, empty when it ran.
 */
export const runScripts = (root) => Promise.all(SCRIPT_NAMES.map((name) => runScript(root, name)));
