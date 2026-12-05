export const POSIX = 'posix';
export const POWERSHELL = 'powershell';


// What the tokenizer needs to know of each shell: the escape character, what it escapes inside double quotes (null: anything),
// what ends a command, and what a number that touches a redirect can be (`2>&1`, PowerShell's `*>&1`):
export const SYNTAX = {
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


/**
 * Tells whether a character is blank: a space, a tab or a carriage return (a line break is not).
 * @param {string | undefined} char The character.
 * @returns {boolean} True for a blank.
 */
export const isSpace = (char) => char === ' ' || char === '\t' || char === '\r';
