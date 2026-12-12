// A lead developer's approval of a kickoff file (brief.md, harness-fit.md): flat frontmatter with `approved-by` and `approved`.

import { readPeople } from './config.mjs';
import { DATE_FORMAT } from './constants.mjs';
import { readOptional } from './files.mjs';
import { parseFrontmatter } from './frontmatter.mjs';


// The first thing wrong with an approval, or `approved`:
const stateOf = (approvedBy, approved, leadDevelopers) =>
{
  if (!approvedBy) return 'awaiting';
  if (!DATE_FORMAT.test(approved)) return 'no-date';
  if (leadDevelopers.length === 0) return 'no-lead';
  if (!leadDevelopers.some((email) => email.toLowerCase() === approvedBy.toLowerCase())) return 'other-lead';

  return 'approved';
};


// What each state of an approval says, from the labels of the file and of the config and the escaped emails. Only `approved` is not a problem:
const SENTENCES = {
  'approved': ({ file, by, approved }) => `${file} approved by ${by} on ${approved}.`,
  'awaiting': ({ file }) => `${file} awaits the lead developer's approval.`,
  'no-date': ({ file }) => `${file} has no valid approval date.`,
  'no-lead': ({ file, config, by }) => `${file} is approved by ${by}, but ${config} names no lead developer.`,
  'other-lead': ({ file, by, leads }) => `${file} is approved by ${by}, not a lead developer (${leads}).`,
};

const keepText = (text) => text;


/**
 * Says what the approval of a kickoff file is, as one sentence.
 * @param {{ file: string, config: string }} labels How the sentence names the file and the config.
 * @param {{ state: string, approvedBy: string, approved: string, leadDevelopers: string[] }} approval What `readApproval` returns.
 * @param {(text: string) => string} [escape] Applied to each email; none by default.
 * @returns {string} The sentence, ending in a period.
 */
export const describeApproval = ({ file, config }, approval, escape = keepText) => SENTENCES[approval.state]({
  file,
  config,
  by: escape(approval.approvedBy),
  approved: approval.approved,
  leads: approval.leadDevelopers.map(escape).join(', '),
});


/**
 * Reads a kickoff file and the state of its approval.
 * @param {string} path The file path.
 * @param {{ data: object }} config What `readConfig` returns; its `leadDeveloper` lists the lead developers, and a value that is not a list of strings names none.
 * @returns {{ state: 'approved' | 'awaiting' | 'no-date' | 'no-lead' | 'other-lead', body: string, approvedBy: string, approved: string, leadDevelopers: string[] } | null}
 * The first thing wrong with the approval as its `state`, in the order of the union; null when the file is missing.
 */
export const readApproval = (path, config) =>
{
  const text = readOptional(path);
  if (text === null) return null;

  const { data, body } = parseFrontmatter(text);
  const { 'approved-by': approvedBy = '', approved = '' } = data;
  const leadDevelopers = readPeople(config.data, 'leadDeveloper') ?? [];

  return {
    state: stateOf(approvedBy, approved, leadDevelopers),
    body,
    approvedBy,
    approved,
    leadDevelopers,
  };
};
