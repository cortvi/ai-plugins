// The lead developer's approval of a kickoff file (brief.md, stack.md): flat frontmatter with `approved-by` and `approved`.

import { readOptional } from '../shared/files.mjs';
import { DATE_FORMAT } from './constants.mjs';
import { parseFrontmatter } from './frontmatter.mjs';


// The first thing wrong with an approval, or `approved`:
const stateOf = (approvedBy, approved, leadDeveloper) =>
{
  if (!approvedBy) return 'awaiting';
  if (!DATE_FORMAT.test(approved)) return 'no-date';
  if (!leadDeveloper) return 'no-lead';
  if (approvedBy.toLowerCase() !== leadDeveloper.toLowerCase()) return 'other-lead';

  return 'approved';
};


/**
 * Reads a kickoff file and the state of its approval.
 * @param {string} path The file path.
 * @param {{ data: object }} config What `loadConfig` returns; a lead developer that is not a string is none.
 * @returns {{ state: 'approved' | 'awaiting' | 'no-date' | 'no-lead' | 'other-lead', body: string, approvedBy: string, approved: string, leadDeveloper: string } | null}
 * The first thing wrong with the approval as its `state`, in the order of the union; null when the file is missing.
 */
export const readApproval = (path, config) =>
{
  const text = readOptional(path);
  if (text === null) return null;

  const { data, body } = parseFrontmatter(text);
  const { 'approved-by': approvedBy = '', approved = '' } = data;
  const leadDeveloper = typeof config.data.leadDeveloper === 'string' ? config.data.leadDeveloper.trim() : '';

  return {
    state: stateOf(approvedBy, approved, leadDeveloper),
    body,
    approvedBy,
    approved,
    leadDeveloper,
  };
};
