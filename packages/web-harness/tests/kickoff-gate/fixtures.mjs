import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { decisionOf, makeRepo, reasonOf, runScript, writeFile } from '../helpers.mjs';


export const SCRIPT = 'kickoff-gate/index.mjs';
const LEAD = 'lead@example.com';

// A kickoff file approved by this email on this date:
export const approvedBy = (email, date = '2026-11-20') => `---\napproved-by: ${email}\napproved: ${date}\n---\n# File\n`;
export const APPROVED = approvedBy(LEAD);
export const AWAITING = '---\napproved-by:\napproved:\n---\n# File\n';

// A project whose brief.md and stack.md have this text (null: no file) and whose config names this lead developer:
export const makeProject = ({ brief = APPROVED, stack = APPROVED, lead = LEAD } = {}) =>
{
  const root = makeRepo({ config: { leadDeveloper: lead } });

  for (const [name, text] of [['brief', brief], ['stack', stack]])
  {
    if (text === null) rmSync(join(root, '.project', `${name}.md`), { force: true });
    else writeFile(join(root, '.project', `${name}.md`), text);
  }

  return root;
};

// The result of an edit of a path (relative to `cwd`, which is the root unless said otherwise):
export const check = (root, path, { tool = 'Write', mode = undefined, cwd = root } = {}) => runScript(SCRIPT, {
  cwd,
  hook_event_name: 'PreToolUse',
  tool_name: tool,
  tool_input: tool === 'NotebookEdit' ? { notebook_path: path } : { file_path: path },
  permission_mode: mode,
});

export { decisionOf, reasonOf };
