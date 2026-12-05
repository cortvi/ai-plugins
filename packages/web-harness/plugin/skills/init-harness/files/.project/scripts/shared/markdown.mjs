// A code span: a run of backticks, the text and a run of as many. Authors write them on purpose, so they stay as written:
const CODE_SPAN = /(?<!`)(`+)(?!`)([\s\S]*?[^`])\1(?!`)/g;
// What Markdown reads as markup in a line of text (`&` only where it would start an entity):
const MARKUP = /[\\*_[\]<>#~]|&(?=#?\w+;)/g;
// `<`, `>` and an entity's `&` become entities, which every viewer shows as written; the rest get a backslash:
const ENTITIES = {
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;',
};


export const code = (text) => `\`${text}\``;

const escapeChar = (char) => ENTITIES[char] ?? `\\${char}`;

export const escaper = (pattern) => (text) => text.replace(pattern, escapeChar);

// Applies `escape` to the text outside its code spans:
export const mapOutsideCode = (text, escape) =>
{
  let result = '';
  let end = 0;
  for (const span of text.matchAll(CODE_SPAN))
  {
    result += escape(text.slice(end, span.index)) + span[0];
    end = span.index + span[0].length;
  }

  return result + escape(text.slice(end));
};

// Text from a record, a commit, the config or a test title, as one line of Markdown that shows as written: the markup
// characters are escaped outside the code spans, and so is what would turn the line into a list item:
export const escapeMarkdown = (text) => mapOutsideCode(text, escaper(MARKUP)).replace(/^(\d+)([.)])/, '$1\\$2').replace(/^[-+]/, '\\$&');

// A link to a file, with its path as written from the folder of the generated file (`/` separators); the target is URL-encoded:
export const link = (text, path) => `[${text}](${path.split('/').map((part) => encodeURIComponent(part).replace(/[()]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)).join('/')})`;
