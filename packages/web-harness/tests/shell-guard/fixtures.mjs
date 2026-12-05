import assert from 'node:assert/strict';
import { decisionOf, git, makeFolder, makeRepo, reasonOf, runScript } from '../helpers.mjs';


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

export const check = (command, { cwd = onFeature, tool = 'Bash' } = {}) => runScript(SCRIPT, {
  cwd,
  hook_event_name: 'PreToolUse',
  tool_name: tool,
  tool_input: { command },
});

export const assertDenied = (commands, pattern, options) =>
{
  for (const command of commands)
  {
    const result = check(command, options);

    assert.equal(result.status, 0, command);
    assert.equal(decisionOf(result), 'deny', command);
    assert.match(reasonOf(result), pattern, command);
  }
};

export const assertAllowed = (commands, options) =>
{
  for (const command of commands)
  {
    const result = check(command, options);

    assert.equal(result.status, 0, command);
    assert.equal(decisionOf(result), null, `${command} -> ${reasonOf(result)}`);
  }
};
