const POSIX = 'posix';
const POWERSHELL = 'powershell';
const MAX_NESTING = 5;

// What the tokenizer needs to know of each shell: the escape character, what it escapes inside double quotes (null: anything),
// what ends a command, and what a number that touches a redirect can be (`2>&1`, PowerShell's `*>&1`):
const SYNTAX = {
  [POSIX]: {
    escape: '\\',
    escapable: '"\\$`',
    breaks: new Set(['\n', ';', '|', '(', ')', '`']),
    descriptor: /^\d+$/,
  },
  [POWERSHELL]: {
    escape: '`',
    escapable: null,
    breaks: new Set(['\n', ';', '|', '(', ')', '{', '}']),
    descriptor: /^(\d+|\*)$/,
  },
};

// The shell that the command after `eval` or `iex` is written in:
const EVALS = new Map([
  ['eval', POSIX],
  ['iex', POWERSHELL],
  ['invoke-expression', POWERSHELL],
]);

const isPosixFlag = (arg) => /^-[a-z]*c$/i.test(arg);
// PowerShell takes any prefix of `-Command`:
const isPowerShellFlag = (arg) => /^-[a-z]+$/i.test(arg) && 'command'.startsWith(arg.slice(1).toLowerCase());
const isCmdFlag = (arg) => /^\/[ck]$/i.test(arg);

// The programs that run a command string, with the shell that string is written in and the flag that introduces it.
// `cmd` reads backslashes as path separators, like PowerShell:
const SHELL_PROGRAMS = new Map([
  ...['bash', 'sh', 'zsh', 'dash', 'ksh'].map((name) => [name, { shell: POSIX, isCommandFlag: isPosixFlag }]),
  ...['pwsh', 'powershell'].map((name) => [name, { shell: POWERSHELL, isCommandFlag: isPowerShellFlag }]),
  ['cmd', { shell: POWERSHELL, isCommandFlag: isCmdFlag }],
]);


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


// Gives the index after the quoted string that starts at `start`, or the end of the text when it isn't closed:
const skipQuoted = (text, start, escape) =>
{
  const quote = text[start];
  let index = start + 1;
  while (index < text.length && text[index] !== quote) index += quote === '"' && text[index] === escape ? 2 : 1;

  return Math.min(index + 1, text.length);
};


// Gives the index of the `)` that closes a `$(` whose contents start at `start`, or the end of the text:
const findClosingParen = (text, start, escape) =>
{
  let depth = 1;
  let index = start;
  while (index < text.length)
  {
    const char = text[index];
    if (char === escape)
    {
      index += 2;
      continue;
    }

    if (char === '\'' || char === '"')
    {
      index = skipQuoted(text, index, escape);
      continue;
    }

    if (char === '(') depth++;
    if (char === ')' && --depth === 0) return index;

    index++;
  }

  return text.length;
};


// Reads the `$(...)` that starts at `at`, or a pair of backticks in POSIX. Gives the command inside and the index after it, or null:
const readSubstitution = (text, at, shell) =>
{
  const { escape } = SYNTAX[shell];
  let close;
  let inner;

  if (text.startsWith('$(', at))
  {
    close = findClosingParen(text, at + 2, escape);
    inner = text.slice(at + 2, close);
  }
  else if (text[at] === '`' && shell === POSIX)
  {
    close = at + 1;
    while (close < text.length && text[close] !== '`') close += text[close] === escape ? 2 : 1;
    inner = text.slice(at + 1, close);
  }
  else
  {
    return null;
  }

  return {
    inner,
    end: Math.min(close + 1, text.length),
  };
};


// Reads the PowerShell here-string that starts at `at`: `@'` or `@"`, a line break, then text up to a line that starts with `'@` or `"@`.
// Gives its text, its quote and the index after it, or null when no here-string starts there:
const readHereString = (text, at) =>
{
  const opening = /^@(['"])[ \t]*\r?\n/.exec(text.slice(at));
  if (!opening) return null;

  const [marker, quote] = opening;
  const bodyStart = at + marker.length;
  const close = text.indexOf(`\n${quote}@`, bodyStart - 1);

  return {
    quote,
    text: text.slice(bodyStart, close === -1 ? text.length : close).replace(/\r$/, ''),
    end: close === -1 ? text.length : close + 3,
  };
};


// The commands of every `$(...)` in a text:
const findSubstitutions = (text, shell) =>
{
  const found = [];
  for (let index = 0; index < text.length; index++)
  {
    const substitution = readSubstitution(text, index, shell);
    if (!substitution) continue;

    found.push({ text: substitution.inner, shell, isSubstitution: true });
    index = substitution.end - 1;
  }

  return found;
};


// Splits a command line into segments of words, following the quoting rules of the shell it is written in. Quotes group
// words and are removed, comments and heredoc bodies are skipped, redirect targets and descriptors are dropped,
// and the commands inside `$(...)` in double quotes are returned apart. A segment that runs inside a substitution
// has `isSubstitution` set: its output is consumed by the command around it. An unquoted substitution leaves a mark in
// the word it stands in (the `$` of `$(...)`, an opening backtick), so that word never reads as a plain one, and the
// command around it goes on after the substitution:
const tokenize = (command, shell) =>
{
  const { escape, escapable, breaks, descriptor } = SYNTAX[shell];
  const isPowerShell = shell === POWERSHELL;
  const segments = [];
  const nested = [];
  const heredocs = [];
  // For each open parenthesis, whether it opens a `$(`:
  const parens = [];
  // The words of the command around each open substitution:
  const outer = [];
  let tokens = [];
  let word = '';
  let hasWord = false;
  let skipWord = false;
  let isInBackticks = false;
  let quote = '';
  let index = 0;

  // POSIX groups commands with `{ ...; }`, where the braces are words of their own. Anywhere else they belong to a word (`${name}`, `{a,b}`):
  const isGroupBrace = (char, next) =>
  {
    if (isPowerShell || hasWord) return false;

    return char === '}' || (char === '{' && (next === undefined || isSpace(next) || next === '\n'));
  };

  const endWord = () =>
  {
    if (!hasWord) return;
    if (!skipWord) tokens.push(word);

    skipWord = false;
    word = '';
    hasWord = false;
  };

  // A number that touches a redirect is a descriptor, not an argument:
  const endRedirectWord = () =>
  {
    if (!descriptor.test(word))
    {
      endWord();
      return;
    }

    word = '';
    hasWord = false;
  };

  const endSegment = () =>
  {
    endWord();
    skipWord = false;
    if (tokens.length) segments.push(Object.assign(tokens, { isSubstitution: outer.length > 0 }));

    tokens = [];
  };

  while (index < command.length)
  {
    const at = index++;
    const char = command[at];
    const next = command[index];

    // Inside quotes:
    if (quote)
    {
      if (char === quote)
      {
        // PowerShell writes a quote inside a string of the same quote by doubling it:
        if (isPowerShell && next === quote)
        {
          word += quote;
          index++;
          continue;
        }

        quote = '';
        continue;
      }

      // Single quotes hold everything as it is. Double quotes have escapes and substitutions:
      if (quote === '"')
      {
        if (char === escape && next !== undefined && (escapable?.includes(next) ?? true))
        {
          word += next;
          index++;
          continue;
        }

        const substitution = readSubstitution(command, at, shell);
        if (substitution)
        {
          nested.push({ text: substitution.inner, shell, isSubstitution: true });
          word += command.slice(at, substitution.end);
          index = substitution.end;
          continue;
        }
      }

      word += char;
      continue;
    }

    // Outside quotes:
    if (char === '\'' || char === '"')
    {
      quote = char;
      hasWord = true;
      continue;
    }

    const hereString = isPowerShell && !hasWord ? readHereString(command, at) : null;
    if (hereString)
    {
      if (hereString.quote === '"') nested.push(...findSubstitutions(hereString.text, shell));

      word += hereString.text;
      hasWord = true;
      index = hereString.end;
      continue;
    }

    if (char === escape)
    {
      // Before a line break it continues the line; anywhere else it makes the next character a plain one:
      const isContinuation = next === '\n' || (next === '\r' && command[index + 1] === '\n');
      if (isContinuation)
      {
        endWord();
        index += next === '\r' ? 2 : 1;
      }
      else if (next !== undefined)
      {
        word += next;
        hasWord = true;
        index++;
      }

      continue;
    }

    // A `#` that starts a word comments out the rest of the line:
    if (char === '#' && !hasWord)
    {
      while (index < command.length && command[index] !== '\n') index++;
      continue;
    }

    if (isSpace(char))
    {
      endWord();
      continue;
    }

    if (breaks.has(char) || isGroupBrace(char, next))
    {
      let isOpening = false;
      let isClosing = false;
      if (char === '`')
      {
        isOpening = !isInBackticks;
        isClosing = isInBackticks;
        isInBackticks = !isInBackticks;
      }

      if (char === '(')
      {
        isOpening = command[at - 1] === '$';
        parens.push(isOpening);
      }

      if (char === ')') isClosing = parens.pop() === true;

      if (isOpening)
      {
        // The word that holds the substitution is kept, marked, and the command goes on after the substitution's own commands:
        if (char === '`')
        {
          word += char;
          hasWord = true;
        }

        endWord();
        outer.push(tokens);
        tokens = [];
      }
      else
      {
        endSegment();
        if (isClosing) tokens = outer.pop();
      }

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
      endRedirectWord();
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
      endRedirectWord();

      // PowerShell's `<# ... #>` comment:
      if (isPowerShell && next === '#')
      {
        const end = command.indexOf('#>', index + 1);
        index = end === -1 ? command.length : end + 2;
        continue;
      }

      if (isPowerShell || next !== '<' || command[index + 1] === '<') continue;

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

  // Substitutions that are never closed:
  while (outer.length)
  {
    tokens = outer.pop();
    endSegment();
  }

  return { segments, nested };
};


/**
 * Gives the lowercase name of a command word: no folder, no `.exe`-like extension.
 * @param {string} word A command word such as `/usr/bin/git` or `Git.exe`.
 * @returns {string} The name, e.g. `git`.
 */
export const commandName = (word) => word.split(/[\\/]/).pop().toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');


// The command strings a segment hands to another shell (`bash -c '...'`, `pwsh -Command ...`, `eval ...`, `iex ...`),
// each with the shell it is written in. It is a substitution when the segment is:
const findShellCommands = (segment) =>
{
  const commands = [];
  const { isSubstitution } = segment;

  segment.forEach((word, position) =>
  {
    const name = commandName(word);
    const rest = segment.slice(position + 1);

    if (EVALS.has(name)) commands.push({ text: rest.join(' '), shell: EVALS.get(name), isSubstitution });

    const program = SHELL_PROGRAMS.get(name);
    if (!program) return;

    const flag = rest.findIndex(program.isCommandFlag);
    if (flag !== -1) commands.push({ text: rest.slice(flag + 1).join(' '), shell: program.shell, isSubstitution });
  });

  return commands;
};


/**
 * Splits a Bash or PowerShell command line into the commands it runs, as lists of words. Splits on
 * `;`, `&`, `&&`, `|`, `||`, newlines, parentheses, backticks (Bash) and braces outside quotes; removes
 * quotes and comments; ignores heredoc bodies, here-strings and redirect targets; and also returns the commands
 * inside `bash -c`, `pwsh -Command`, `eval`, `iex` and the `$(...)` of double-quoted strings. Each is read
 * in the shell it is written in.
 * @param {string} command The command line.
 * @param {string} [shell] The shell it is written in, as `getShell` gives it (default Bash).
 * @param {number} [depth] The nesting level, for internal use.
 * @param {boolean} [isSubstitution] Whether the command is itself inside a substitution, for internal use.
 * @returns {string[][]} One list of words per command. A list has `isSubstitution` set when the command runs inside
 * a `$(...)` or backticks, so its output is consumed by another command.
 */
export const parseCommand = (command, shell = POSIX, depth = 0, isSubstitution = false) =>
{
  if (depth > MAX_NESTING) throw new Error('The command nests shells too deeply to check');

  const { segments, nested } = tokenize(command, shell);
  for (const segment of segments) segment.isSubstitution ||= isSubstitution;

  const inner = [...nested, ...segments.flatMap(findShellCommands)];

  return [...segments, ...inner.flatMap((item) => parseCommand(item.text, item.shell, depth + 1, item.isSubstitution))];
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


/**
 * Tells which shell a Bash or PowerShell tool input is written in.
 * @param {object} input The hook input.
 * @returns {string} The shell to give `parseCommand`: PowerShell for the PowerShell tool, Bash for any other.
 */
export const getShell = (input) => (input.tool_name === 'PowerShell' ? POWERSHELL : POSIX);
