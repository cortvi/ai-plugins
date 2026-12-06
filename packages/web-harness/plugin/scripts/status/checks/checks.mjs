// Checks.

import { PROBLEM_MARKER } from '../../shared/constants.mjs';
import { PASS_MARKER } from '../constants.mjs';
import { checkScripts } from './package-scripts.mjs';
import { checkRecords } from './records.mjs';


export const buildChecks = (config, roles, folders) =>
{
  const problems = [
    ...checkScripts(config),
    ...config.problems,
    ...roles.problems,
    ...checkRecords(folders, roles.identifiers),
  ];
  return problems.length > 0 ? problems.map((problem) => `- ${PROBLEM_MARKER} ${problem}`) : [`${PASS_MARKER} All checks pass.`];
};
