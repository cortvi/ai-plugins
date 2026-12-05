// The gaps: `it.todo` and `test.fixme`, the known missing tests.

import { escapeMarkdown } from '../shared/markdown.mjs';
import { GAPS_HEADING, TITLE_SEPARATOR } from './constants.mjs';
import { fileHeading } from './report.mjs';
import { kindOf, marked } from './titles.mjs';


// `it.todo` and `test.fixme` are the gaps; a suite marked `fixme` is listed like any other:
const isGap = ({ flags, children }) => flags.includes('todo') || (flags.includes('fixme') && !children);

const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;

// The gaps with the `describe` titles above them:
export const collectGaps = (nodes, parents = []) => nodes.flatMap((node) =>
{
  if (isGap(node)) return [{
    kind: kindOf(node),
    titles: [...parents, node.title],
  }];

  return node.children ? collectGaps(node.children, [...parents, node.title]) : [];
});

export const buildGaps = (files) =>
{
  const withGaps = files.filter((file) => file.gaps.length > 0);
  if (withGaps.length === 0) return [];

  const total = withGaps.reduce((sum, file) => sum + file.gaps.length, 0);
  return [
    `## ${GAPS_HEADING}`,
    '',
    `Known missing tests: an \`it.todo\` is a case to write later, a \`test.fixme\` a test known to fail. ${plural(total, 'gap')} in ${plural(withGaps.length, 'file')}.`,
    '',
    ...withGaps.flatMap((file) => [
      fileHeading(file.path, file),
      '',
      ...file.gaps.map(({ kind, titles }) => `- ${marked(kind, titles.map(escapeMarkdown).join(TITLE_SEPARATOR))}`),
      '',
    ]),
  ];
};
