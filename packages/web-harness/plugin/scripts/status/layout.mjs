// The shapes the sections of status.md are built from.

import { escapeMarkdown } from '../shared/markdown.mjs';
import { PACKAGE_MARKER } from './constants.mjs';
import { groupByPackage } from './packages.mjs';


export const section = (title, lines) => [`## ${title}`, '', ...lines, ''];

export const joinBlocks = (blocks) => blocks.flatMap((block, index) => (index === 0 ? block : ['', ...block]));

// A bullet whose lines each show on their own line: the next ones are indented to stay in the item, and every line but the
// last ends with a backslash hard break (a text that ends in a backslash was escaped to two, so the break still follows):
export const buildItem = (lines) => lines.map((line, index) => `${index === 0 ? '- ' : '  '}${line}${index < lines.length - 1 ? '\\' : ''}`);

// The records as `build` shows them: those of the root first, as they are, then a subsection of `level` heading marks for each
// package. With no package named, nothing is added to the root's lines:
export const buildByPackage = (entries, level, build) =>
{
  const { root, packages } = groupByPackage(entries);
  return joinBlocks([
    ...(root.length > 0 ? [build(root)] : []),
    ...packages.map(([path, own]) => [`${'#'.repeat(level)} ${PACKAGE_MARKER} ${escapeMarkdown(path)}`, '', ...build(own)]),
  ]);
};
