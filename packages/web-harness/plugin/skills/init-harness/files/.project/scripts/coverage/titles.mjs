// How the `describe`, `it` and `test` titles are written.

import { SEPARATOR } from '../shared/constants.mjs';
import { escapeMarkdown } from '../shared/markdown.mjs';
import { KIND_MARKERS } from './constants.mjs';


// The kind of marker a node carries, or null:
export const kindOf = ({ flags }) =>
{
  if (flags.includes('todo')) return 'todo';
  if (flags.includes('fixme')) return 'fixme';
  if (flags.includes('skip')) return 'skipped';

  return flags.includes('only') ? 'only' : null;
};

export const marked = (kind, text) => `${KIND_MARKERS[kind]}${SEPARATOR}${text}`;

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
