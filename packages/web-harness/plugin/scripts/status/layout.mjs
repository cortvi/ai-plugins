// The shapes the sections of status.md are built from.

export const section = (title, lines) => [`## ${title}`, '', ...lines, ''];

export const joinBlocks = (blocks) => blocks.flatMap((block, index) => (index === 0 ? block : ['', ...block]));

// A bullet whose lines each show on their own line: the next ones are indented to stay in the item, and every line but the
// last ends with a backslash hard break (a text that ends in a backslash was escaped to two, so the break still follows):
export const buildItem = (lines) => lines.map((line, index) => `${index === 0 ? '- ' : '  '}${line}${index < lines.length - 1 ? '\\' : ''}`);
