import { decide } from '../../plugin/scripts/cms-guard/decide.mjs';
import { assertAllowed as assertAllowedBy, assertBlocked, makeRepo, runScript, toPreToolUse } from '../helpers.mjs';


export const SCRIPT = 'cms-guard/index.mjs';
export const root = makeRepo();

const toInput = (root, command, tool = 'Bash', mode = undefined) => toPreToolUse({ command }, { cwd: root, tool, mode });

// Runs the hook script as Claude Code does, for the tests of its entry file. The rest call `decide` in this process:
export const check = (root, command, tool, mode) => runScript(SCRIPT, toInput(root, command, tool, mode));

// Whether the hook asks or denies the commands depends on the permission mode, which the tests of its entry file cover:
export const assertAsks = (root, commands, pattern = /./, tool = 'Bash') => assertBlocked(decide, (command) => toInput(root, command, tool), commands, pattern);

export const assertAllowed = (root, commands, tool = 'Bash') => assertAllowedBy(decide, (command) => toInput(root, command, tool), commands);
