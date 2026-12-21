// Waiting on humans.

import { SEPARATOR } from '../../shared/constants.mjs';
import { escapeMarkdown } from '../../shared/markdown.mjs';
import { byText } from '../../shared/sort.mjs';
import { BLOCKING_MARKER, RECIPIENT_MARKER } from '../constants.mjs';
import { RECORD_FORMATS } from '../formats.mjs';
import { buildItem, joinBlocks, showPackages } from '../layout.mjs';
import { linkRecord } from '../links.mjs';
import { isBlocking, recipientOf, sectionText } from '../records.mjs';
import { showRecipient } from '../roles.mjs';


const { section: QUESTION_SECTION, empty: NO_QUESTION } = RECORD_FORMATS.question.summary;


// A bullet with its title line and the question under it:
const buildQuestion = (question) =>
{
  const title = [
    linkRecord(question),
    ...(isBlocking(question) ? [BLOCKING_MARKER] : []),
    ...showPackages(question),
  ];
  return buildItem([
    title.join(SEPARATOR),
    escapeMarkdown(sectionText(question.body, QUESTION_SECTION) || NO_QUESTION),
  ]);
};

// The questions of each recipient, in the order of `questions`:
const groupByRecipient = (questions) =>
{
  const recipients = new Map();
  for (const question of questions)
  {
    const recipient = recipientOf(question);
    recipients.set(recipient, [...(recipients.get(recipient) ?? []), question]);
  }
  return recipients;
};

export const buildWaitingOnHumans = (questions, identifiers) =>
{
  if (questions.length === 0) return ['No open questions.'];

  const recipients = [...groupByRecipient(questions)].sort(([a], [b]) => byText(a, b));
  return joinBlocks(recipients.map(([recipient, questionsOf]) =>
  {
    const own = questionsOf.sort((a, b) => Number(isBlocking(b)) - Number(isBlocking(a)) || byText(a.id, b.id));
    return [`### ${RECIPIENT_MARKER} ${escapeMarkdown(showRecipient(recipient, identifiers))}`, '', ...own.flatMap(buildQuestion)];
  }));
};
