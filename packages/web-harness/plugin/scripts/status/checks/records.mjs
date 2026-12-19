// The problems of the records.

import { code } from '../../shared/markdown.mjs';
import { linkRecord } from '../links.mjs';
import { SECTION_HEADING, readSections } from '../records.mjs';
import { RECORD_FORMATS } from './formats.mjs';
import { checkOptions } from './options.mjs';


// Whether a field or a section is required of a record, by its rule and the frontmatter as written:
const isNeeded = (rule, written) => rule.needed?.(written) ?? true;

// A field the record lacks, or one whose value breaks its rule:
const checkFields = (entry, fields, identifiers) => Object.entries(fields).flatMap(([name, rule]) =>
{
  const value = entry.written[name];
  if (!value) return isNeeded(rule, entry.written) ? [`has no ${code(name)}.`] : [];
  if (rule.valid && !rule.valid(value, entry, identifiers)) return [`has a ${code(name)} that is not ${rule.expected}.`];

  return [];
});

// Text is any line that is neither blank nor the heading of a subsection:
const hasText = (lines) => lines.some((line) => line.trim() && !SECTION_HEADING.test(line));

// The heading of a section, as a problem names it:
const headingOf = (title) => code(`## ${title}`);

const checkSection = (title, lines) =>
{
  const heading = headingOf(title);
  if (lines === undefined) return [`has no ${heading} section.`];
  if (!hasText(lines)) return [`has an empty ${heading} section.`];

  return [];
};

// The sections the record lacks, but those its format does not need, and those it leaves empty:
const checkSections = (entry, sections, lines) => Object.entries(sections).flatMap(([title, rule]) =>
  (isNeeded(rule, entry.written) || lines.has(title) ? checkSection(title, lines.get(title)) : []));

// The sections the format says are `last` that the record has before another one:
const checkLast = (sections, lines) =>
{
  const lastTitle = [...lines.keys()].at(-1);
  return Object.entries(sections)
    .filter(([title, rule]) => rule.last && lines.has(title) && title !== lastTitle)
    .map(([title]) => `has a ${headingOf(title)} section that is not last.`);
};

// The problems of one record, in the order of its format, then the sections out of place:
const checkRecord = (kind, entry, identifiers) =>
{
  const { fields, sections } = RECORD_FORMATS[kind];
  const { leading, sections: lines } = readSections(entry.body);
  return [
    ...checkFields(entry, fields, identifiers),
    ...(hasText(leading) ? ['has text before its first section.'] : []),
    ...checkSections(entry, sections, lines),
    ...('Options' in sections && hasText(lines.get('Options') ?? []) ? checkOptions(lines.get('Options')) : []),
    ...checkLast(sections, lines),
  ];
};

// Each problem starts with the link to its record. `folders` maps a kind to its entries:
export const checkRecords = (folders, identifiers) => Object.entries(folders)
  .flatMap(([kind, entries]) => entries.flatMap((entry) => checkRecord(kind, entry, identifiers).map((problem) => `${linkRecord(entry)} ${problem}`)));
