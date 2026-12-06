// The kickoff: the approvals of the brief and of the harness fit, and the tech lead the kickoff gate waits for.

import { describeApproval } from '../../shared/approval.mjs';
import { hasTechLead } from '../../shared/config.mjs';
import { PROBLEM_MARKER } from '../../shared/constants.mjs';
import { code, escapeMarkdown } from '../../shared/markdown.mjs';
import { BRIEF_LINK, CONFIG_LINK, FIT_LINK } from '../links.mjs';


const NO_BRIEF = `No brief yet: the developer runs ${code('/kickoff')}.`;
const NO_FIT = `No harness fit yet: ${code('/kickoff')} writes it once the brief is approved.`;
const NO_TECH_LEAD = `${CONFIG_LINK} names no ${code('techLead')}: change work waits until the developer names one.`;


// One bullet: what the file's approval is, or that the file is missing (`approval` is null):
const buildBullet = (approval, link, missing) =>
{
  if (approval === null) return `- ${PROBLEM_MARKER} ${missing}`;

  const text = describeApproval({ file: link, config: CONFIG_LINK }, approval, escapeMarkdown);
  return approval.state === 'approved' ? `- ${text}` : `- ${PROBLEM_MARKER} ${text}`;
};

// The brief's bullet, then the harness fit's, then one when the config names no tech lead, as the kickoff gate waits for all three.
// Each file is what `readApproval` returns, and `config` what `loadConfig` returns:
export const buildKickoff = (brief, fit, config) => [
  buildBullet(brief, BRIEF_LINK, NO_BRIEF),
  buildBullet(fit, FIT_LINK, NO_FIT),
  ...(hasTechLead(config.data) ? [] : [`- ${PROBLEM_MARKER} ${NO_TECH_LEAD}`]),
];
