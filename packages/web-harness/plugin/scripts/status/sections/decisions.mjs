// Decisions.

import { SEPARATOR } from '../../shared/constants.mjs';
import { escapeMarkdown } from '../../shared/markdown.mjs';
import { buildItem, buildPackageLine } from '../layout.mjs';
import { linkRecord } from '../links.mjs';


const buildDecision = (decision) => buildItem([
  `${linkRecord(decision)}${SEPARATOR}${escapeMarkdown(decision.data.title || decision.id)}`,
  ...buildPackageLine(decision),
]);

export const buildDecisions = (decisions) =>
{
  if (decisions.length === 0) return ['No decisions recorded.'];

  return decisions.flatMap(buildDecision);
};
