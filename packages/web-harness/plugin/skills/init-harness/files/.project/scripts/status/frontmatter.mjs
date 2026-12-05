// Frontmatter: flat `key: value` lines between two `---` fences.

const FRONTMATTER_FENCE = '---';


const cleanValue = (raw) =>
{
  const value = raw.trim();
  const quoted = value.match(/^(["'])(.*?)\1/);
  if (quoted) return quoted[2];
  return value.replace(/(^|\s)#.*$/, '').trim();
};

export const parseFrontmatter = (text) =>
{
  const lines = text.split('\n');
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === FRONTMATTER_FENCE);
  if (lines[0].trim() !== FRONTMATTER_FENCE || end === -1)
  {
    return {
      data: {},
      body: text,
    };
  }

  const data = {};
  for (const line of lines.slice(1, end))
  {
    const match = line.match(/^([A-Za-z][\w-]*):(.*)$/);
    if (match) data[match[1]] = cleanValue(match[2]);
  }
  return {
    data,
    body: lines.slice(end + 1).join('\n'),
  };
};
