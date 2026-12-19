// Frontmatter: flat `key: value` lines between two `---` fences.

const FRONTMATTER_FENCE = '---';


const cleanValue = (raw) =>
{
  const value = raw.trim();
  const quoted = value.match(/^(["'])(.*?)\1/);
  if (quoted) return quoted[2];
  return value.replace(/(^|\s)#.*$/, '').trim();
};

/**
 * Splits a text at its frontmatter fences.
 * @param {string} text The file text, with `\n` line endings.
 * @returns {{ lines: string[], body: string } | null} The lines between the fences, as written, and the text after them; null when the text has no frontmatter.
 */
export const splitFrontmatter = (text) =>
{
  const lines = text.split('\n');
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === FRONTMATTER_FENCE);
  if (lines[0].trim() !== FRONTMATTER_FENCE || end === -1) return null;

  return {
    lines: lines.slice(1, end),
    body: lines.slice(end + 1).join('\n'),
  };
};

export const parseFrontmatter = (text) =>
{
  const split = splitFrontmatter(text);
  if (split === null)
  {
    return {
      data: {},
      body: text,
    };
  }

  const data = {};
  for (const line of split.lines)
  {
    const match = line.match(/^([A-Za-z][\w-]*):(.*)$/);
    if (match) data[match[1]] = cleanValue(match[2]);
  }
  return {
    data,
    body: split.body,
  };
};
