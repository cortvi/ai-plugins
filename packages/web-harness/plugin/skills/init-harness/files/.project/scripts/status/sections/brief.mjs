// The brief and its approval.

import { PROBLEM_MARKER } from '../../shared/constants.mjs';
import { readOptional } from '../../shared/files.mjs';
import { code, escapeMarkdown } from '../../shared/markdown.mjs';
import { DATE_FORMAT } from '../checks/formats.mjs';
import { BRIEF_PATH } from '../constants.mjs';
import { parseFrontmatter } from '../frontmatter.mjs';
import { BRIEF_LINK } from '../links.mjs';


const problem = (text) => [`- ${PROBLEM_MARKER} ${text}`];

// One bullet: the first thing wrong with the brief's approval, or who approved it and when. `config` is what `loadConfig`
// returns; a lead developer that is not a string is none:
export const buildBrief = (config) =>
{
  const text = readOptional(BRIEF_PATH);
  if (text === null) return problem(`No brief yet: the developer runs ${code('/kickoff')}.`);

  const { 'approved-by': approvedBy, approved } = parseFrontmatter(text).data;
  const leadDeveloper = typeof config.data.leadDeveloper === 'string' ? config.data.leadDeveloper.trim() : '';
  if (!approvedBy) return problem(`${BRIEF_LINK} awaits the lead developer's approval.`);
  if (!DATE_FORMAT.test(approved ?? '')) return problem(`${BRIEF_LINK} has no valid approval date.`);
  if (leadDeveloper && approvedBy.toLowerCase() !== leadDeveloper.toLowerCase())
  {
    return problem(`${BRIEF_LINK} is approved by ${escapeMarkdown(approvedBy)}, not the lead developer (${escapeMarkdown(leadDeveloper)}).`);
  }

  return [`- Approved by ${escapeMarkdown(approvedBy)} on ${approved}.`];
};
