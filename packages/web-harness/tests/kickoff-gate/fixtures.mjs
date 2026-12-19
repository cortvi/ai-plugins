import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { decide } from '../../plugin/scripts/kickoff-gate/decide.mjs';
import { APPROVED as APPROVED_FIELDS, LEAD, LEAD_CONFIG, entryText, runScript, toPreToolUse, writeFile } from '../helpers.mjs';


export const SCRIPT = 'kickoff-gate/index.mjs';
export const BRIEF = '.project/brief.md';
export const FIT = '.project/harness-fit.md';
export const CONFIG = '.project/config.json';
// The config of a set up project: the gate also waits for a tech lead:
export const SETUP_CONFIG = { ...LEAD_CONFIG, techLead: [LEAD] };

// A kickoff file approved by this email on this date:
export const approvedBy = (email, date = APPROVED_FIELDS.approved) => entryText({
  'approved-by': email,
  'approved': date,
}, '# File');
export const APPROVED = entryText(APPROVED_FIELDS, '# File');
export const AWAITING = approvedBy('', '');

// Gives a repo these kickoff files (null: no file) and this config (null: none), by rewriting or removing the three files:
export const setProject = (root, { brief = APPROVED, fit = APPROVED, config = SETUP_CONFIG } = {}) =>
{
  const files = {
    [BRIEF]: brief,
    [FIT]: fit,
    [CONFIG]: config && JSON.stringify(config),
  };

  for (const [path, text] of Object.entries(files))
  {
    if (text === null) rmSync(join(root, path), { force: true });
    else writeFile(join(root, path), text);
  }
};

// The hook input of an edit of a path (relative to `cwd`, which is the root unless said otherwise):
const toInput = (root, path, { tool = 'Write', mode = undefined, cwd = root } = {}) => toPreToolUse(
  tool === 'NotebookEdit' ? { notebook_path: path } : { file_path: path },
  { cwd, tool, mode },
);

// Runs the hook script as Claude Code does, for the tests of its entry file. The rest call `decide` in this process:
export const checkEntry = (root, path, options) => runScript(SCRIPT, toInput(root, path, options));

// The reason the gate stops an edit of a path, or null:
export const check = (root, path, options) => decide(toInput(root, path, options));
