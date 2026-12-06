import { describeApproval, readApproval } from '../shared/approval.mjs';
import { readConfig } from '../shared/config.mjs';
import { BRIEF_PATH, CONFIG_PATH, REMODEL_PATH } from '../shared/constants.mjs';


/**
 * Lists what keeps the kickoff gate closed.
 * @param {string} root The project root.
 * @returns {string[]} A sentence for a config that is not valid JSON (alone), else one when the config names no tech lead, then one per file that is not approved, e.g. `.project/brief.md is missing.`; empty when the gate is open.
 */
export const findProblems = (root) =>
{
  const config = readConfig(root);
  // Without a readable lead developer no approval counts, and the config is the cause:
  if (!config.valid) return [`${CONFIG_PATH} is not valid JSON.`];

  const { techLead } = config.data;
  const hasTechLead = typeof techLead === 'string' && techLead.trim() !== '';

  const fileProblems = [BRIEF_PATH, REMODEL_PATH].flatMap((path) =>
  {
    const approval = readApproval(`${root}/${path}`, config);
    if (approval === null) return [`${path} is missing.`];
    if (approval.state === 'approved') return [];

    return [describeApproval({ file: path, config: CONFIG_PATH }, approval)];
  });

  return hasTechLead ? fileProblems : [`${CONFIG_PATH} names no techLead.`, ...fileProblems];
};
