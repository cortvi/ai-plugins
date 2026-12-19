// Waiting on humans.

import { SEPARATOR } from '../../shared/constants.mjs';
import { escapeMarkdown } from '../../shared/markdown.mjs';
import { byText } from '../../shared/sort.mjs';
import { BLOCKING_MARKER, RECIPIENT_MARKER, UNASSIGNED } from '../constants.mjs';
import { buildByPackage, buildItem, joinBlocks } from '../layout.mjs';
import { linkRecord, showReference } from '../links.mjs';
import { sectionText } from '../records.mjs';
import { showRecipient } from '../roles.mjs';


// A bullet with its link, the question under it, and what it is about last:
const buildQuestion = (question, records) =>
{
  const { data, body } = question;
  const meta = [
    ...(data.blocking === 'true' ? [BLOCKING_MARKER] : []),
    linkRecord(question),
  ];
  return buildItem([
    meta.join(SEPARATOR),
    escapeMarkdown(sectionText(body, 'Question') || 'no question text'),
    ...(data.ref ? [showReference(data.ref, records)] : []),
  ]);
};

export const buildWaitingOnHumans = (questions, identifiers, records) =>
{
  if (questions.length === 0) return ['No open questions.'];

  const recipients = [...new Set(questions.map(({ data }) => data.to || UNASSIGNED))].sort(byText);
  return joinBlocks(recipients.map((recipient) =>
  {
    const own = questions
      .filter(({ data }) => (data.to || UNASSIGNED) === recipient)
      .sort((a, b) => Number(b.data.blocking === 'true') - Number(a.data.blocking === 'true') || byText(a.data.id, b.data.id));
    return [`### ${RECIPIENT_MARKER} ${escapeMarkdown(showRecipient(recipient, identifiers))}`, '', ...buildByPackage(own, 4, (group) => group.flatMap((question) => buildQuestion(question, records)))];
  }));
};
