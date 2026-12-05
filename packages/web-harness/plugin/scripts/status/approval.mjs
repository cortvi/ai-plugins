// The lead developer's approval of a kickoff file (brief.md, stack.md): flat frontmatter with `approved-by` and `approved`.

import { readOptional } from '../shared/files.mjs';
import { escapeMarkdown } from '../shared/markdown.mjs';
import { DATE_FORMAT } from './checks/formats.mjs';
import { parseFrontmatter } from './frontmatter.mjs';


/**
 * Reads a kickoff file and the state of its approval. `problem` is the first thing wrong with it, or null when it is approved.
 * @param {string} path The file path.
 * @param {string} link The Markdown link to the file, as status.md shows it.
 * @param {{ data: object }} config What `loadConfig` returns; a lead developer that is not a string is none.
 * @returns {{ body: string, problem: string | null, approvedBy: string, approved: string } | null} Null when the file is missing.
 */
export const readApproval = (path, link, config) =>
{
  const text = readOptional(path);
  if (text === null) return null;

  const { data, body } = parseFrontmatter(text);
  const { 'approved-by': approvedBy = '', approved = '' } = data;
  const leadDeveloper = typeof config.data.leadDeveloper === 'string' ? config.data.leadDeveloper.trim() : '';
  const result = {
    body,
    approvedBy,
    approved,
  };

  if (!approvedBy) return { ...result, problem: `${link} awaits the lead developer's approval.` };
  if (!DATE_FORMAT.test(approved)) return { ...result, problem: `${link} has no valid approval date.` };
  if (leadDeveloper && approvedBy.toLowerCase() !== leadDeveloper.toLowerCase())
  {
    return { ...result, problem: `${link} is approved by ${escapeMarkdown(approvedBy)}, not the lead developer (${escapeMarkdown(leadDeveloper)}).` };
  }

  return { ...result, problem: null };
};
