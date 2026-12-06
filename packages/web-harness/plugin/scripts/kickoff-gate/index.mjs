import { askOrDeny, getCwd, readInput, run } from '../shared/hook.mjs';
import { findRoot, hasProject } from '../shared/project.mjs';
import { findProblems } from './gate.mjs';
import { getTarget, isOpen, relativeTo } from './target.mjs';


const HINTS = {
  approve: 'Approve only if the lead developer authorized this edit.',
  instead: 'tell the developer, who has the lead developer approve the brief and the stack plan first.',
};


run(async () =>
{
  const input = await readInput();
  const cwd = getCwd(input);
  const target = getTarget(input, cwd);

  const root = findRoot(cwd);
  if (!root || !hasProject(root)) return;

  const relative = relativeTo(root, target);
  if (relative === null || isOpen(relative)) return;

  // The approvals are read from the project root, as the status script does:
  process.chdir(root);
  const problems = findProblems();
  if (problems.length === 0) return;

  askOrDeny(input, `Change work waits for the approved brief and stack plan: ${problems.join('; ')}.`, HINTS);
});
