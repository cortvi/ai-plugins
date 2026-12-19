// Decisions, questions and assumptions: one file each.

import { existsSync, readdirSync } from 'node:fs';
import { readText } from '../shared/files.mjs';
import { parseFrontmatter } from '../shared/frontmatter.mjs';
import { byText } from '../shared/sort.mjs';
import { UNASSIGNED } from './constants.mjs';


const README_FILE = 'README.md';

// A line that opens a section of the body (`## Context`), `###` and deeper too; a single `#` is the record's title.
// The Checks tell the text of a section from its headings by it:
export const SECTION_HEADING = /^\s*#{2,}\s/;
// A line that opens a `##` section, with its title; `###` and deeper stay inside their section:
const SECTION_TITLE = /^\s*##\s+(.+?)\s*$/;


// The `.md` files of a folder, sorted, without its README; a missing folder holds none:
const listMarkdown = (dir) =>
{
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.endsWith('.md') && name !== README_FILE).sort(byText);
};

// Every entry of a folder with its frontmatter as the file has it (`data`), its `id`, which falls back to the file name, its body
// and its path:
export const loadEntries = (dir) => listMarkdown(dir).map((file) =>
{
  const { data, body } = parseFrontmatter(readText(`${dir}/${file}`));
  return {
    data,
    id: data.id || file.replace(/\.md$/, ''),
    body: body.trim(),
    path: `${dir}/${file}`,
  };
}).sort((a, b) => byText(a.id, b.id));

// Who a question or an assumption is addressed to; one with no `to` is unassigned:
export const recipientOf = ({ data }) => data.to || UNASSIGNED;

// Whether a question blocks work until it is answered:
export const isBlocking = ({ data }) => data.blocking === 'true';

// A body's `leading` lines, before the first `##` section, which belong to none, and the lines of each `##` section, by title:
export const readSections = (body) =>
{
  const leading = [];
  const sections = new Map();
  let lines = leading;
  for (const line of body.split('\n'))
  {
    const title = line.match(SECTION_TITLE)?.[1];
    if (title === undefined)
    {
      lines.push(line);
      continue;
    }

    lines = sections.get(title) ?? [];
    sections.set(title, lines);
  }
  return { leading, sections };
};

// The text of one `##` section as one line: its paragraphs and line breaks joined with spaces, without the heading marks of its
// subsections; a missing section has none:
export const sectionText = (body, title) => (readSections(body).sections.get(title) ?? [])
  .map((line) => line.replace(/^\s*#+\s+/, '').trim())
  .filter(Boolean)
  .join(' ');
