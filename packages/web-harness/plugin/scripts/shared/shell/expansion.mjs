// A variable (`$name`), a substitution (`$(...)`, a backtick) or a brace expansion (`{a,b}`) in a word:
const EXPANSION_PATTERN = /[${`]/;


/**
 * Tells whether a word holds something the shell expands, so its value is not known before the command runs.
 * @param {string} word A word of a segment.
 * @returns {boolean} True when the word's value is unknown.
 */
export const hasExpansion = (word) => EXPANSION_PATTERN.test(word);
