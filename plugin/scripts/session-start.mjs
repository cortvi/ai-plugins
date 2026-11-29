import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { promisify } from 'node:util';
import { emit, findRoot, getCwd, git, hasProject, readInput, run } from './lib.mjs';


// The output style `/init-harness` sets in the project's settings:
const CONDUCTOR_STYLE = 'web-agentic-harness:Conductor';
const SETTINGS_FILE = '.claude/settings.json';
const LOCAL_SETTINGS_FILE = '.claude/settings.local.json';
// Both scripts run at once, so the hook (30 s) waits for the slower one:
const SCRIPT_TIMEOUT_MS = 20000;
const SCRIPTS = ['.project/scripts/status.mjs', '.project/scripts/coverage.mjs'];
const GIT_CONFIG_UNSET = 1;
const UNINITIALISED_MESSAGE = 'Harness not initialised: run /web-agentic-harness:init-harness';
const STYLE_MESSAGE = `Conductor is not the active output style, so the harness rules are not loaded. Tell the developer to run /web-agentic-harness:init-harness or set "outputStyle": "${CONDUCTOR_STYLE}" in .claude/settings.json, then restart Claude Code.`;

const execFileAsync = promisify(execFile);


const inject = (text) =>
{
  emit({
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: text,
    },
  });
};


const readEmail = (root) =>
{
  try {
    return git(['config', 'user.email'], root).trim();
  }
  catch (error) {
    // `git config` exits 1 when the key is unset:
    if (error.status === GIT_CONFIG_UNSET) return '';

    throw error;
  }
};


// The settings files Claude Code reads, highest precedence first (https://code.claude.com/docs/en/settings).
// The shared file loads from the launch folder, not the repo root. In a git repo the local file lives at the repo
// root, except on Windows; the launch-folder copy is read too, and the root one wins.
// User settings come last:
const getSettingsFiles = (cwd, root) =>
{
  const isLocalAtRoot = root !== null && root !== cwd && process.platform !== 'win32';

  return [
    ...isLocalAtRoot ? [`${root}/${LOCAL_SETTINGS_FILE}`] : [],
    `${cwd}/${LOCAL_SETTINGS_FILE}`,
    `${cwd}/${SETTINGS_FILE}`,
    `${process.env.CLAUDE_CONFIG_DIR ?? `${homedir()}/.claude`}/settings.json`,
  ];
};


// The first settings file that sets `outputStyle` wins. A file that is missing or is not valid JSON sets nothing,
// as Claude Code ignores it too:
const readOutputStyle = (cwd, root) =>
{
  for (const file of getSettingsFiles(cwd, root))
  {
    let value;
    try {
      value = JSON.parse(readFileSync(file, 'utf8')).outputStyle;
    }
    catch {
      continue;
    }

    if (value !== undefined) return value;
  }

  return null;
};


// Runs a generated-file script and returns a note for the injected text when it can't: its output is ignored.
const runScript = async (root, script) =>
{
  const generated = script.split('/').pop().replace(/\.mjs$/, '.md');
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


run(async () =>
{
  const input = await readInput();
  const cwd = getCwd(input);
  const root = findRoot(cwd);
  const isInitialised = root !== null && hasProject(root);
  const styleNote = readOutputStyle(cwd, root) === CONDUCTOR_STYLE ? '' : STYLE_MESSAGE;

  if (!isInitialised)
  {
    inject([UNINITIALISED_MESSAGE, styleNote].filter(Boolean).join('\n\n'));
    return;
  }

  const scriptNotes = await Promise.all(SCRIPTS.map((script) => runScript(root, script)));

  inject([
    `Git email: ${readEmail(root) || 'not set'}.`,
    styleNote,
    ...scriptNotes,
  ].filter(Boolean).join('\n\n'));
});
