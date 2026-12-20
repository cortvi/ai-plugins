// The shapes the sections of status.md are built from.

import { code } from '../shared/markdown.mjs';
import { PACKAGE_MARKER } from './constants.mjs';
import { packagesOf } from './packages.mjs';


export const section = (title, lines) => [`## ${title}`, '', ...lines, ''];

export const joinBlocks = (blocks) => blocks.flatMap((block, index) => (index === 0 ? block : ['', ...block]));

// A bullet whose lines each show on their own line: the next ones are indented to stay in the item, and every line but the
// last ends with a backslash hard break (a text that ends in a backslash was escaped to two, so the break still follows):
export const buildItem = (lines) => lines.map((line, index) => `${index === 0 ? '- ' : '  '}${line}${index < lines.length - 1 ? '\\' : ''}`);

// The line that ends the bullet of a record with the package folders it names, in its order. A record of the root, or with
// no `packages`, has none:
export const buildPackageLine = (entry) =>
{
  const paths = packagesOf(entry);
  return paths.length > 0 ? [`${PACKAGE_MARKER} ${paths.map(code).join(' ')}`] : [];
};
