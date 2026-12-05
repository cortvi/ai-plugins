// The top comment: the first `/** */` block before any code, as plain text. Lines that only carry a pragma
// such as `@vitest-environment` are dropped, and a comment left empty by that does not count.

const cleanComment = (comment) =>
{
  const lines = comment
    .replace(/^\/\*+/, '')
    .replace(/\*+\/$/, '')
    .split('\n')
    .map((line) => line.replace(/^\s*\*? ?/, '').trimEnd())
    .filter((line) => !line.startsWith('@'));

  return lines.join('\n').trim();
};

export const findReason = (comments) => comments.map(cleanComment).find(Boolean) ?? '';
