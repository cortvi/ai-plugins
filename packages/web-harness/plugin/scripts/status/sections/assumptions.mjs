// Open assumptions.

import { SEPARATOR } from '../../shared/constants.mjs';
import { escapeMarkdown } from '../../shared/markdown.mjs';
import { RECORD_FORMATS } from '../formats.mjs';
import { buildByPackage, buildItem } from '../layout.mjs';
import { linkRecord } from '../links.mjs';
import { recipientOf, sectionText } from '../records.mjs';
import { showRecipient } from '../roles.mjs';


const { section: ASSUMPTION_SECTION, empty: NO_ASSUMPTION } = RECORD_FORMATS.assumption.summary;


const buildAssumption = (assumption, identifiers) =>
{
  const { data, body } = assumption;
  const heading = [
    linkRecord(assumption),
    ...(data.by ? [`by ${escapeMarkdown(data.by)}`] : []),
    `confirms: **${escapeMarkdown(showRecipient(recipientOf(assumption), identifiers))}**`,
  ];
  return buildItem([
    heading.join(SEPARATOR),
    escapeMarkdown(sectionText(body, ASSUMPTION_SECTION) || NO_ASSUMPTION),
  ]);
};

export const buildAssumptions = (assumptions, identifiers) =>
{
  if (assumptions.length === 0) return ['No open assumptions.'];

  return buildByPackage(assumptions, 3, (own) => own.flatMap((assumption) => buildAssumption(assumption, identifiers)));
};
