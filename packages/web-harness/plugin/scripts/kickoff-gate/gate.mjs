import { describeApproval, readApproval } from '../shared/approval.mjs';
import { readConfig } from '../shared/config.mjs';
import { BRIEF_PATH, CONFIG_PATH, STACK_PATH } from '../shared/constants.mjs';


/**
 * Lists what keeps the kickoff gate closed.
 * @param {string} root The project root.
 * @returns {string[]} A sentence per file that is not approved, e.g. `.project/brief.md is missing.`, or one for a config that is not valid JSON; empty when the gate is open.
 */
export const findProblems = (root) =>
{
  const config = readConfig(root);
  // Without a readable lead developer no approval counts, and the config is the cause:
  if (!config.valid) return [`${CONFIG_PATH} is not valid JSON.`];

  return [BRIEF_PATH, STACK_PATH].flatMap((path) =>
  {
    const approval = readApproval(`${root}/${path}`, config);
    if (approval === null) return [`${path} is missing.`];
    if (approval.state === 'approved') return [];

    return [describeApproval({ file: path, config: CONFIG_PATH }, approval)];
  });
};
