export const GLOB_PATTERN = /[*?[]/;


/**
 * Turns a glob into a regular expression.
 * @param {string} glob The glob.
 * @returns {RegExp} The expression that matches a whole name.
 */
export const toGlobPattern = (glob) =>
{
  const source = glob.replace(/\[!?[^\]]+\]|[*?]|[\\^$.+(){}|[\]]/g, (part) =>
  {
    if (part === '*') return '.*';
    if (part === '?') return '.';
    if (part.length > 1) return part.replace(/^\[!/, '[^');

    return `\\${part}`;
  });

  return new RegExp(`^${source}$`);
};
