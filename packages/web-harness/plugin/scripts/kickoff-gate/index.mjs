import { dirname } from 'node:path';
import { BYPASS_NOTE, askOrDeny, getCwd, readInput, run } from '../shared/hook.mjs';
import { findProject } from '../shared/project.mjs';
import { findProblems } from './gate.mjs';
import { getTarget, isOpen, relativeTo } from './target.mjs';


const APPROVE_NOTE = 'Approve only if the lead developer authorized this edit.';
const INSTEAD_NOTE = 'Tell the developer, who names the tech lead in the config and has the lead developer approve the brief and the harness remodel first.';


run(async () =>
{
  const input = await readInput();
  const cwd = getCwd(input);
  const target = getTarget(input, cwd);

  // The project of the edited file, wherever the session runs:
  const root = findProject(dirname(target));
  if (!root) return;

  const relative = relativeTo(root, target);
  if (relative === null || isOpen(relative)) return;

  const problems = findProblems(root);
  if (problems.length === 0) return;

  const reason = `Change work waits for the project setup: ${problems.join(' ')}`;

  askOrDeny(input, {
    ask: `${reason} ${APPROVE_NOTE}`,
    deny: `${reason} ${BYPASS_NOTE} ${INSTEAD_NOTE}`,
  });
});
