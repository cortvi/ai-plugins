import { readApproval } from '../status/approval.mjs';
import { loadConfig } from '../status/config.mjs';
import { BRIEF_PATH, CONFIG_PATH, STACK_PATH } from '../status/constants.mjs';


// Why a kickoff file doesn't count yet, for each state `readApproval` gives:
const PROBLEMS = {
  'awaiting': 'is not approved yet',
  'no-date': 'has no valid approval date',
  'no-lead': `is approved, but ${CONFIG_PATH} names no lead developer`,
  'other-lead': 'is approved by someone other than the lead developer',
};
const MISSING = 'is missing';


/**
 * Lists what keeps the kickoff gate closed. Reads the files relative to the working directory, so run it from the project root.
 * @returns {string[]} A sentence part per file that is not approved, e.g. `.project/brief.md is missing`; empty when the gate is open.
 */
export const findProblems = () =>
{
  const config = loadConfig();

  return [BRIEF_PATH, STACK_PATH].flatMap((path) =>
  {
    const approval = readApproval(path, config);
    if (approval?.state === 'approved') return [];

    return [`${path} ${approval ? PROBLEMS[approval.state] : MISSING}`];
  });
};
