// How the `describe`, `it` and `test` titles are written.

import { SEPARATOR } from '../shared/constants.mjs';
import { escapeMarkdown } from '../shared/markdown.mjs';
import { KINDS } from './constants.mjs';


// The kind of marker a node carries, or null:
export const kindOf = ({ flags }) => Object.keys(KINDS).find((kind) => flags.includes(KINDS[kind].flag)) ?? null;

export const marked = (kind, text) => `${KINDS[kind].marker}${SEPARATOR}${text}`;

const describeNode = (node) =>
{
  const kind = kindOf(node);
  const title = escapeMarkdown(node.title);

  return kind === null ? title : marked(kind, title);
};

export const listNodes = (nodes, level = 0) => nodes.flatMap((node) => [
  `${'  '.repeat(level)}- ${describeNode(node)}`,
  ...(node.children ? listNodes(node.children, level + 1) : []),
]);
