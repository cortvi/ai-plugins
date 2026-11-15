const SEGMENT_BREAKS = new Set(['\n', ';', '|', '(', ')', '`', '{', '}']);
const ESCAPABLE_IN_QUOTES = '"\\$`';
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh', 'pwsh', 'powershell', 'cmd']);
const SHELL_COMMAND_FLAG = /^(-[a-z]*c|-command|\/[ck])$/i;
const SUBSTITUTION_PATTERN = /\$\(|`/;
const MAX_NESTING = 5;


const isSpace = (char) => char === ' ' || char === '\t' || char === '\r';


// Reads the word after `<<`, with or without quotes:
const readDelimiter = (text, start) =>
{
  let index = start;
  while (isSpace(text[index])) index++;

  const quote = text[index] === '\'' || text[index] === '"' ? text[index] : '';
  if (quote) index++;

  let delimiter = '';
  while (index < text.length && (quote ? text[index] !== quote : !/[\s;|&<>()]/.test(text[index])))
  {
    delimiter += text[index];
    index++;
  }

  return {
    delimiter,
    end: quote ? index + 1 : index,
  };
};


// Gives the index after the line that closes a heredoc body:
const skipHeredoc = (text, start, heredoc) =>
{
  let index = start;
  while (index < text.length)
  {
    const newline = text.indexOf('\n', index);
    const lineEnd = newline === -1 ? text.length : newline;
    const raw = text.slice(index, lineEnd).replace(/\r$/, '');
    const line = heredoc.stripTabs ? raw.replace(/^\t+/, '') : raw;

    index = lineEnd + 1;
    if (line === heredoc.delimiter) return index;
  }

  return text.length;
};


// Splits a command line into segments of words. Quotes group words and are removed, heredoc bodies
// are skipped, redirect targets are dropped and double-quoted substitutions are returned apart:
const tokenize = (command) =>
{
  const segments = [];
  const nested = [];
  const heredocs = [];
  let tokens = [];
  let word = '';
  let hasWord = false;
  let skipWord = false;
  let quote = '';
  let quoted = '';
  let index = 0;

  const endWord = () =>
  {
    if (!hasWord) return;
    if (!skipWord) tokens.push(word);

    skipWord = false;
    word = '';
    hasWord = false;
  };

  const endSegment = () =>
  {
    endWord();
    skipWord = false;
    if (tokens.length) segments.push(tokens);

    tokens = [];
  };

  while (index < command.length)
  {
    const char = command[index];
    const next = command[index + 1];
    index++;

    // Inside quotes:
    if (quote)
    {
      if (char === quote)
      {
        if (quote === '"' && SUBSTITUTION_PATTERN.test(quoted)) nested.push(quoted);

        quote = '';
        quoted = '';
        continue;
      }

      const isEscape = quote === '"' && char === '\\' && next !== undefined && ESCAPABLE_IN_QUOTES.includes(next);
      const text = isEscape ? next : char;
      if (isEscape) index++;

      word += text;
      quoted += text;
      continue;
    }

    // Outside quotes:
    if (char === '\'' || char === '"')
    {
      quote = char;
      hasWord = true;
      continue;
    }

    const isContinuation = (char === '\\' || char === '`') && (next === '\n' || (next === '\r' && command[index + 1] === '\n'));
    if (isContinuation)
    {
      endWord();
      index += next === '\r' ? 2 : 1;
      continue;
    }

    if (isSpace(char))
    {
      endWord();
      continue;
    }

    if (SEGMENT_BREAKS.has(char))
    {
      endSegment();
      while (char === '\n' && heredocs.length) index = skipHeredoc(command, index, heredocs.shift());
      continue;
    }

    if (char === '&')
    {
      if (next !== '>')
      {
        endSegment();
        continue;
      }

      // `&>file`:
      endWord();
      index += command[index + 1] === '>' ? 2 : 1;
      skipWord = true;
      continue;
    }

    if (char === '>')
    {
      endWord();
      if (next === '>') index++;

      // `>&2` duplicates a descriptor, anything else names a file that is written, not read:
      if (command[index] === '&')
      {
        index++;
        while (/[\d-]/.test(command[index] ?? '')) index++;
        continue;
      }

      skipWord = true;
      continue;
    }

    if (char === '<')
    {
      endWord();
      if (next !== '<' || command[index + 1] === '<') continue;

      // `<<DELIM` or `<<-DELIM`; the body starts on the next line:
      const stripTabs = command[index + 1] === '-';
      const { delimiter, end } = readDelimiter(command, index + (stripTabs ? 2 : 1));
      heredocs.push({ delimiter, stripTabs });
      index = end;
      continue;
    }

    word += char;
    hasWord = true;
  }

  endSegment();

  return { segments, nested };
};


/**
 * Gives the lowercase name of a command word: no folder, no `.exe`-like extension.
 * @param {string} word A command word such as `/usr/bin/git` or `Git.exe`.
 * @returns {string} The name, e.g. `git`.
 */
export const commandName = (word) => word.split(/[\\/]/).pop().toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');


// The command strings a segment hands to another shell (`bash -c '...'`, `eval ...`):
const findShellCommands = (segment) =>
{
  const commands = [];

  segment.forEach((word, position) =>
  {
    const name = commandName(word);
    const rest = segment.slice(position + 1);

    if (name === 'eval') commands.push(rest.join(' '));
    if (!SHELLS.has(name)) return;

    const flag = rest.findIndex((arg) => SHELL_COMMAND_FLAG.test(arg));
    if (flag !== -1) commands.push(rest.slice(flag + 1).join(' '));
  });

  return commands;
};


/**
 * Splits a Bash or PowerShell command line into the commands it runs, as lists of words. Splits on
 * `;`, `&`, `&&`, `|`, `||`, newlines, parentheses, backticks and braces outside quotes; removes
 * quotes; ignores heredoc bodies and redirect targets; and also returns the commands inside
 * `bash -c`, `pwsh -Command`, `eval` and double-quoted `$(...)`.
 * @param {string} command The command line.
 * @param {number} [depth] The nesting level, for internal use.
 * @returns {string[][]} One list of words per command.
 */
export const parseCommand = (command, depth = 0) =>
{
  if (depth > MAX_NESTING) throw new Error('The command nests shells too deeply to check');

  const { segments, nested } = tokenize(command);
  const inner = [...nested, ...segments.flatMap(findShellCommands)];

  return [...segments, ...inner.flatMap((text) => parseCommand(text, depth + 1))];
};


/**
 * Reads the command string of a Bash or PowerShell tool input.
 * @param {object} input The hook input.
 * @returns {string} The command.
 */
export const getCommand = (input) =>
{
  const command = input.tool_input?.command;
  if (typeof command !== 'string') throw new Error('The tool input has no command string');

  return command;
};
