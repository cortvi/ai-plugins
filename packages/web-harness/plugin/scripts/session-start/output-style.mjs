import { homedir } from 'node:os';
import { readJsonOptional } from '../shared/files.mjs';


// The output style `/init-harness` sets in the project's settings:
export const CONDUCTOR_STYLE = 'web-harness:Conductor';
const SETTINGS_FILE = '.claude/settings.json';
const LOCAL_SETTINGS_FILE = '.claude/settings.local.json';
const STYLE_MESSAGE = `Conductor is not the active output style, so the harness rules are not loaded. Tell the developer to run /web-harness:init-harness or set "outputStyle": "${CONDUCTOR_STYLE}" in .claude/settings.json, then restart Claude Code.`;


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
      value = readJsonOptional(file)?.outputStyle;
    }
    catch {
      continue;
    }

    if (value !== undefined) return value;
  }

  return null;
};


/**
 * Gives the note to inject when Conductor is not the active output style.
 * @param {string} cwd The hook input's `cwd`.
 * @param {string | null} root The project root, or null outside a git work tree.
 * @returns {string} The note, or an empty string when Conductor is active.
 */
export const getStyleNote = (cwd, root) => (readOutputStyle(cwd, root) === CONDUCTOR_STYLE ? '' : STYLE_MESSAGE);
