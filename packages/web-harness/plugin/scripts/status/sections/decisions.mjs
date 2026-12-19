// Decisions.

import { SEPARATOR } from '../../shared/constants.mjs';
import { escapeMarkdown } from '../../shared/markdown.mjs';
import { buildByPackage } from '../layout.mjs';
import { linkRecord } from '../links.mjs';


const buildDecision = (decision) => `- ${linkRecord(decision)}${SEPARATOR}${escapeMarkdown(decision.data.title || decision.data.id)}`;

export const buildDecisions = (decisions) =>
{
  if (decisions.length === 0) return ['No decisions recorded.'];

  return buildByPackage(decisions, 3, (own) => own.map(buildDecision));
};
