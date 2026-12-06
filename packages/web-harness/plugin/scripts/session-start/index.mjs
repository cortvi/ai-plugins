import { git } from '../shared/git.mjs';
import { emit, getCwd, readInput, run } from '../shared/hook.mjs';
import { findRoot, hasProject } from '../shared/project.mjs';
import { getStyleNote } from './output-style.mjs';
import { runScripts } from './scripts.mjs';


const GIT_CONFIG_UNSET = 1;
const UNINITIALISED_MESSAGE = 'Harness not initialised: run /web-harness:init-harness';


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


run(async () =>
{
  const input = await readInput();
  const cwd = getCwd(input);
  const root = findRoot(cwd);
  const isInitialised = root !== null && hasProject(root);
  const styleNote = getStyleNote(cwd, root);

  if (!isInitialised)
  {
    inject([UNINITIALISED_MESSAGE, styleNote].filter(Boolean).join('\n\n'));
    return;
  }

  const scriptNotes = await runScripts(root);

  inject([
    `Git email: ${readEmail(root) || 'not set'}.`,
    styleNote,
    ...scriptNotes,
  ].filter(Boolean).join('\n\n'));
});
