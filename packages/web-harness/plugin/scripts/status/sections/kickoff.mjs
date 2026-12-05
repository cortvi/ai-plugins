// The kickoff: the approvals of the brief and of the stack plan.

import { PROBLEM_MARKER } from '../../shared/constants.mjs';
import { code, escapeMarkdown } from '../../shared/markdown.mjs';
import { readApproval } from '../approval.mjs';
import { BRIEF_PATH, STACK_PATH } from '../constants.mjs';
import { BRIEF_LINK, STACK_LINK } from '../links.mjs';


const NO_BRIEF = `No brief yet: the developer runs ${code('/kickoff')}.`;
const NO_STACK = `No stack plan yet: ${code('/kickoff')} writes it once the brief is approved.`;


// One bullet: the first thing wrong with the file's approval, or who approved it and when:
const buildBullet = (path, link, missing, config) =>
{
  const approval = readApproval(path, link, config);
  if (approval === null) return `- ${PROBLEM_MARKER} ${missing}`;
  if (approval.problem) return `- ${PROBLEM_MARKER} ${approval.problem}`;

  return `- ${link} approved by ${escapeMarkdown(approval.approvedBy)} on ${approval.approved}.`;
};

// The brief's bullet, then the stack plan's. `config` is what `loadConfig` returns:
export const buildKickoff = (config) => [
  buildBullet(BRIEF_PATH, BRIEF_LINK, NO_BRIEF, config),
  buildBullet(STACK_PATH, STACK_LINK, NO_STACK, config),
];
