// The kickoff: the approvals of the brief and of the harness remodel.

import { describeApproval } from '../../shared/approval.mjs';
import { PROBLEM_MARKER } from '../../shared/constants.mjs';
import { code, escapeMarkdown } from '../../shared/markdown.mjs';
import { BRIEF_LINK, CONFIG_LINK, REMODEL_LINK } from '../links.mjs';


const NO_BRIEF = `No brief yet: the developer runs ${code('/kickoff')}.`;
const NO_REMODEL = `No harness remodel yet: ${code('/kickoff')} writes it once the brief is approved.`;


// One bullet: what the file's approval is, or that the file is missing (`approval` is null):
const buildBullet = (approval, link, missing) =>
{
  if (approval === null) return `- ${PROBLEM_MARKER} ${missing}`;

  const text = describeApproval({ file: link, config: CONFIG_LINK }, approval, escapeMarkdown);
  return approval.state === 'approved' ? `- ${text}` : `- ${PROBLEM_MARKER} ${text}`;
};

// The brief's bullet, then the harness remodel's. Each is what `readApproval` returns:
export const buildKickoff = (brief, remodel) => [
  buildBullet(brief, BRIEF_LINK, NO_BRIEF),
  buildBullet(remodel, REMODEL_LINK, NO_REMODEL),
];
