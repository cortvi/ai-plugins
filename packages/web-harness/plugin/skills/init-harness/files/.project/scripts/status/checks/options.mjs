// The numbered options of a question.

import { code } from '../../shared/markdown.mjs';


const CONFIDENCE_LEVELS = ['🟢 high', '🟡 medium', '🔴 low'];
const MAX_OPTIONS = 3;
// A numbered option, the line it must be written as, a sub-bullet (its indentation and its text), and the labels of its two:
const OPTION_LINE = /^\d+\.\s/;
const OPTION_FORMAT = /^\d+\.\s+\*\*.+\*\*$/;
const BULLET = /^(\s+)[-*+]\s+(.*)$/;
const CONFIDENCE_LABEL = 'Confidence:';
const RISKS_LABEL = 'Risks:';


// The numbered options of the `## Options` section, each with the lines under it:
const splitOptions = (lines) =>
{
  const options = [];
  for (const line of lines)
  {
    if (OPTION_LINE.test(line)) options.push([line]);
    else options.at(-1)?.push(line);
  }
  return options;
};

// The bullets under the bullet at `index`, as deep as it goes:
const nestedBullets = (bullets, index) =>
{
  const [indent] = bullets[index];
  const rest = bullets.slice(index + 1);
  const end = rest.findIndex(([deeper]) => deeper <= indent);
  return (end === -1 ? rest : rest.slice(0, end)).filter(([, text]) => text);
};

const checkOption = ([line, ...lines], number) =>
{
  const label = `option ${number}`;
  const bullets = lines.map((raw) => raw.trimEnd().match(BULLET)).filter(Boolean).map(([, indent, text]) => [indent.length, text]);
  const confidence = bullets.find(([, text]) => text.startsWith(CONFIDENCE_LABEL));
  const risks = bullets.findIndex(([, text]) => text.startsWith(RISKS_LABEL));
  const problems = [];

  if (!OPTION_FORMAT.test(line.trimEnd())) problems.push(`${label} is not written ${code('N. **option**')}.`);
  if (!confidence) problems.push(`${label} has no ${code(`- ${CONFIDENCE_LABEL}`)} line.`);
  else if (!CONFIDENCE_LEVELS.includes(confidence[1].slice(CONFIDENCE_LABEL.length).trim())) problems.push(`${label} has a confidence that is not ${CONFIDENCE_LEVELS.slice(0, -1).join(', ')} or ${CONFIDENCE_LEVELS.at(-1)}.`);
  if (risks === -1) problems.push(`${label} has no ${code(`- ${RISKS_LABEL}`)} line.`);
  else if (nestedBullets(bullets, risks).length === 0) problems.push(`${label} lists no risk under ${code(`- ${RISKS_LABEL}`)}.`);
  return problems;
};

export const checkOptions = (lines) =>
{
  const options = splitOptions(lines);
  return [
    ...(options.length === 0 ? [`has no numbered option under ${code('## Options')}.`] : []),
    ...(options.length > MAX_OPTIONS ? [`has more than ${MAX_OPTIONS} options.`] : []),
    ...options.flatMap((option, index) => checkOption(option, index + 1)),
  ];
};
