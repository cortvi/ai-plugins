// Decisions.

import { SEPARATOR } from '../../shared/constants.mjs';
import { escapeMarkdown } from '../../shared/markdown.mjs';
import { linkRecord } from '../links.mjs';


export const buildDecisions = (decisions) =>
{
  if (decisions.length === 0) return ['No decisions recorded.'];

  return decisions.map((decision) => `- ${linkRecord(decision)}${SEPARATOR}${escapeMarkdown(decision.data.title || decision.data.id)}`);
};
