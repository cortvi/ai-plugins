import { dirname } from 'node:path';
import { getCwd } from '../shared/hook.mjs';
import { findProject } from '../shared/project.mjs';
import { findProblems } from './gate.mjs';
import { getTarget, isOpen, relativeTo } from './target.mjs';


/**
 * Decides on a Write, Edit or NotebookEdit call. Throws when the input has no file path, so the hook fails closed.
 * @param {object} input The hook input.
 * @returns {string | null} The reason to ask about the edit, or deny it in a session that skips permission prompts; null to leave it to the permissions.
 */
export const decide = (input) =>
{
  const target = getTarget(input, getCwd(input));

  // The project of the edited file, wherever the session runs:
  const root = findProject(dirname(target));
  if (!root) return null;

  const relative = relativeTo(root, target);
  if (relative === null || isOpen(relative)) return null;

  const problems = findProblems(root);

  return problems.length === 0 ? null : `Change work waits for the project setup: ${problems.join(' ')}`;
};
