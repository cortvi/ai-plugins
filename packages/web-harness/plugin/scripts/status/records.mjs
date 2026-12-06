// Decisions, questions and assumptions: one file each.

import { existsSync, readdirSync } from 'node:fs';
import { readText } from '../shared/files.mjs';
import { parseFrontmatter } from '../shared/frontmatter.mjs';
import { byText } from '../shared/sort.mjs';


const README_FILE = 'README.md';

// A line that opens a section of the body (`## Context`), `###` and deeper too; a single `#` is the record's title:
export const SECTION_HEADING = /^\s*#{2,}\s/;
// A line that opens a `##` section, with its title; `###` and deeper stay inside their section:
const SECTION_TITLE = /^\s*##\s+(.+?)\s*$/;


// The `.md` files of a folder, sorted, without its README; a missing folder holds none:
const listMarkdown = (dir) =>
{
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.endsWith('.md') && name !== README_FILE).sort(byText);
};

// Every entry of a folder with its frontmatter, its body and its path. The id falls back to the file name; `written` is the
// frontmatter as the file has it, for the Checks:
export const loadEntries = (dir) => listMarkdown(dir).map((file) =>
{
  const { data: written, body } = parseFrontmatter(readText(`${dir}/${file}`));
  const fileId = file.replace(/\.md$/, '');
  return {
    data: {
      ...written,
      id: written.id || fileId,
    },
    written,
    fileId,
    body: body.trim(),
    path: `${dir}/${file}`,
  };
}).sort((a, b) => byText(a.data.id, b.data.id));

// The record's own text, before its sections, as one line: its paragraphs and line breaks joined with spaces, without the
// heading mark of a leading `# Title`:
export const ownText = (body) =>
{
  const lines = body.split('\n');
  const sections = lines.findIndex((line) => SECTION_HEADING.test(line));
  return lines.slice(0, sections === -1 ? lines.length : sections).map((line) => line.replace(/^\s*#+\s+/, '').trim()).filter(Boolean).join(' ');
};

// The lines of each `##` section of a body, by title; the lines before the first one belong to none:
export const readSections = (body) =>
{
  const sections = new Map();
  let lines = [];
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
  return sections;
};
