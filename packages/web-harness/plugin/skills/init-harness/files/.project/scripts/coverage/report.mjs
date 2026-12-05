// The Markdown of the test files, grouped by folder.

import { PROBLEM_MARKER } from '../shared/constants.mjs';
import { code, escapeMarkdown, escaper, link, mapOutsideCode } from '../shared/markdown.mjs';
import { byText } from '../shared/sort.mjs';
import { FILE_MARKER, FOLDER_MARKER, IMPORTS_MARKER } from './constants.mjs';
import { listNodes } from './titles.mjs';


// A paragraph of the top comment that begins with one of these gets it in bold:
const COMMENT_LABELS = ['Why:', 'Left out on purpose:'];
const MISSING_COMMENT_LINE = `${PROBLEM_MARKER} No \`/** */\` comment at the top of the file: add one with why it exists and what is left out on purpose.`;
const NO_TESTS_LINE = 'No `describe`, `it` or `test` calls found.';
// What the top comment's own Markdown cannot keep, raw HTML (`&` only where it would start an entity):
const RAW_HTML = /[<>]|&(?=#?\w+;)/g;


// A link to a file, from the folder of coverage.md (which sits in `.project/`):
export const fileHeading = (text, file) => `### ${FILE_MARKER} ${link(escapeMarkdown(text), `../${file.path}`)}`;

// The top comment as a block quote, a `>` line between paragraphs. A leading `Why:` or `Left out on purpose:` is
// bold. Its own Markdown is kept (authors write backticks and lists there), except raw `<` and `>`:
const quoteReason = (reason) => reason.split(/\n{2,}/).flatMap((paragraph, index) =>
{
  const text = mapOutsideCode(paragraph, escaper(RAW_HTML));
  const label = COMMENT_LABELS.find((candidate) => text.startsWith(candidate));
  const bold = label ? `**${label}**${text.slice(label.length)}` : text;

  return [...(index > 0 ? ['>'] : []), ...bold.split('\n').map((line) => `> ${line}`)];
});

const buildFile = (file) => [
  fileHeading(file.name, file),
  '',
  ...(file.imports.length > 0 ? [`${IMPORTS_MARKER} Imports: ${file.imports.map(code).join(', ')}`, ''] : []),
  ...(file.reason ? quoteReason(file.reason) : [MISSING_COMMENT_LINE]),
  '',
  ...(file.tests.length > 0 ? listNodes(file.tests) : [NO_TESTS_LINE]),
  '',
];

export const buildFolders = (files) =>
{
  const folders = [...new Set(files.map((file) => file.folder))].sort(byText);

  return folders.flatMap((folder) => [
    `## ${FOLDER_MARKER} ${escapeMarkdown(folder)}`,
    '',
    ...files.filter((file) => file.folder === folder).flatMap(buildFile),
  ]);
};
