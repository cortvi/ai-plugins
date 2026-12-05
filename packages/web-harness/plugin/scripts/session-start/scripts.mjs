import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { promisify } from 'node:util';


// Both scripts run at once, so the hook (30 s) waits for the slower one:
const SCRIPT_TIMEOUT_MS = 20000;
// Each is the folder `.project/scripts/<name>/` and writes `<name>.md`:
const SCRIPT_NAMES = ['status', 'coverage'];


const execFileAsync = promisify(execFile);


// Runs a generated-file script and returns a note for the injected text when it can't: its output is ignored.
const runScript = async (root, name) =>
{
  const script = `.project/scripts/${name}/index.mjs`;
  const generated = `${name}.md`;
  if (!existsSync(`${root}/${script}`)) return `${generated} was not regenerated: ${script} is missing.`;

  try {
    await execFileAsync(process.execPath, [script], {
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
 * Regenerates the files of the scripts, all at once.
 * @param {string} root The project root.
 * @returns {Promise<string[]>} A note for each script, empty when it ran.
 */
export const runScripts = (root) => Promise.all(SCRIPT_NAMES.map((name) => runScript(root, name)));
