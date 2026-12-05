// Checks.

import { PROBLEM_MARKER } from '../../shared/constants.mjs';
import { readOptional } from '../../shared/files.mjs';
import { PASS_MARKER } from '../constants.mjs';
import { checkScripts } from './package-scripts.mjs';
import { checkRecords } from './records.mjs';


export const buildChecks = (roles, folders) =>
{
  const text = readOptional('package.json');
  const problems = [
    ...(text === null ? ['No package.json at the project root.'] : checkScripts(text)),
    ...roles.problems,
    ...checkRecords(folders, roles.identifiers),
  ];
  return problems.length > 0 ? problems.map((problem) => `- ${PROBLEM_MARKER} ${problem}`) : [`${PASS_MARKER} All checks pass.`];
};
