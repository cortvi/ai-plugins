// The kickoff: the approvals of the brief and of the stack plan.

import { PROBLEM_MARKER } from '../../shared/constants.mjs';
import { code, escapeMarkdown } from '../../shared/markdown.mjs';
import { BRIEF_LINK, CONFIG_LINK, STACK_LINK } from '../links.mjs';


const NO_BRIEF = `No brief yet: the developer runs ${code('/kickoff')}.`;
const NO_STACK = `No stack plan yet: ${code('/kickoff')} writes it once the brief is approved.`;
// What a bullet says of each state of an approval; only `approved` is not a problem:
const STATES = {
  'approved': (link, { approvedBy, approved }) => `${link} approved by ${escapeMarkdown(approvedBy)} on ${approved}.`,
  'awaiting': (link) => `${link} awaits the lead developer's approval.`,
  'no-date': (link) => `${link} has no valid approval date.`,
  'no-lead': (link, { approvedBy }) => `${link} is approved by ${escapeMarkdown(approvedBy)}, but ${CONFIG_LINK} names no lead developer.`,
  'other-lead': (link, { approvedBy, leadDeveloper }) => `${link} is approved by ${escapeMarkdown(approvedBy)}, not the lead developer (${escapeMarkdown(leadDeveloper)}).`,
};


// One bullet: what the file's approval is, or that the file is missing (`approval` is null):
const buildBullet = (approval, link, missing) =>
{
  if (approval === null) return `- ${PROBLEM_MARKER} ${missing}`;

  const text = STATES[approval.state](link, approval);
  return approval.state === 'approved' ? `- ${text}` : `- ${PROBLEM_MARKER} ${text}`;
};

// The brief's bullet, then the stack plan's. Each is what `readApproval` returns:
export const buildKickoff = (brief, stack) => [
  buildBullet(brief, BRIEF_LINK, NO_BRIEF),
  buildBullet(stack, STACK_LINK, NO_STACK),
];
