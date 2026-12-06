import { describeApproval, readApproval } from '../shared/approval.mjs';
import { readConfig } from '../shared/config.mjs';
import { BRIEF_PATH, CONFIG_PATH, STACK_PATH } from '../shared/constants.mjs';


/**
 * Lists what keeps the kickoff gate closed.
 * @param {string} root The project root.
 * @returns {string[]} A sentence per file that is not approved, e.g. `.project/brief.md is missing.`; empty when the gate is open.
 */
export const findProblems = (root) =>
{
  const config = readConfig(root);

  return [BRIEF_PATH, STACK_PATH].flatMap((path) =>
  {
    const approval = readApproval(`${root}/${path}`, config);
    if (approval === null) return [`${path} is missing.`];
    if (approval.state === 'approved') return [];

    return [describeApproval({ file: path, config: CONFIG_PATH }, approval)];
  });
};
