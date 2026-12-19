import { decide } from '../../plugin/scripts/shell-guard/decide.mjs';
import { assertAllowed as assertAllowedBy, assertBlocked, git, makeFolder, makeRepo, runScript, toPreToolUse } from '../helpers.mjs';


export const SCRIPT = 'shell-guard/index.mjs';

export const bare = makeFolder();

// Repos for the push rules. `develop` has `origin/HEAD` pointing at `develop`.
const makeBranchRepo = (branch) =>
{
  const root = makeRepo();
  if (branch !== 'main') git(root, ['switch', '--quiet', '-c', branch]);

  return root;
};

export const onMain = makeBranchRepo('main');
export const onFeature = makeBranchRepo('feat/contact-form');
export const onDev = makeBranchRepo('dev');
export const onMaster = makeBranchRepo('master');
git(onMaster, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/master']);
export const onDevelop = makeBranchRepo('develop');
git(onDevelop, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop']);
export const onDetached = makeBranchRepo('main');
git(onDetached, ['switch', '--quiet', '--detach']);

export const toSlashes = (path) => path.replaceAll('\\', '/');

// The hook input of a command:
const toInput = (command, { cwd = onFeature, tool = 'Bash', mode = undefined } = {}) => toPreToolUse({ command }, { cwd, tool, mode });

// Runs the hook script as Claude Code does, for the tests of its entry file. The rest call `decide` in this process, as a spawn per command is slow:
export const check = (command, options) => runScript(SCRIPT, toInput(command, options));

export const assertDenied = (commands, pattern, options) => assertBlocked(decide, (command) => toInput(command, options), commands, pattern);

export const assertAllowed = (commands, options) => assertAllowedBy(decide, (command) => toInput(command, options), commands);
