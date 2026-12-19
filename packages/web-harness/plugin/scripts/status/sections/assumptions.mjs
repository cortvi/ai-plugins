// Open assumptions.

import { SEPARATOR } from '../../shared/constants.mjs';
import { escapeMarkdown } from '../../shared/markdown.mjs';
import { UNASSIGNED } from '../constants.mjs';
import { buildByPackage, buildItem } from '../layout.mjs';
import { linkRecord, showFile } from '../links.mjs';
import { sectionText } from '../records.mjs';
import { showRecipient } from '../roles.mjs';


const buildAssumption = (assumption, identifiers) =>
{
  const { data, body } = assumption;
  const heading = [
    linkRecord(assumption),
    ...(data.by ? [`by ${escapeMarkdown(data.by)}`] : []),
    `confirms: **${escapeMarkdown(showRecipient(data.to || UNASSIGNED, identifiers))}**`,
  ];
  const files = (data.files ?? '').split(/\s+/).filter(Boolean).map(showFile);
  return buildItem([
    heading.join(SEPARATOR),
    escapeMarkdown(sectionText(body, 'Assumption') || 'no description'),
    ...(files.length > 0 ? [files.join(SEPARATOR)] : []),
  ]);
};

export const buildAssumptions = (assumptions, identifiers) =>
{
  if (assumptions.length === 0) return ['No open assumptions.'];

  return buildByPackage(assumptions, 3, (own) => own.flatMap((assumption) => buildAssumption(assumption, identifiers)));
};
