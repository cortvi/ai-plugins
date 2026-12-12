// Checks.

import { PROBLEM_MARKER } from '../../shared/constants.mjs';
import { PASS_MARKER } from '../constants.mjs';
import { checkScripts } from './package-scripts.mjs';
import { checkPeople } from './people.mjs';
import { checkRecords } from './records.mjs';


export const buildChecks = (config, roles, folders) =>
{
  const problems = [
    ...checkScripts(config),
    ...checkPeople(config),
    ...config.problems,
    ...roles.problems,
    ...checkRecords(folders, roles.identifiers),
  ];
  return problems.length > 0 ? problems.map((problem) => `- ${PROBLEM_MARKER} ${problem}`) : [`${PASS_MARKER} All checks pass.`];
};
