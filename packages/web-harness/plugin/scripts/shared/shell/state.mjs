import { POWERSHELL, SYNTAX } from './syntax.mjs';


/**
 * Creates the state of one `tokenize` run: the command line and the position in it, the word being read, the
 * segment that word belongs to, and what is open around it (a quote, substitutions, heredocs).
 * @param {string} command The command line.
 * @param {string} shell The shell it is written in.
 * @returns {object} The state, which the readers change as they go.
 */
export const createState = (command, shell) => ({
  command,
  shell,
  syntax: SYNTAX[shell],
  isPowerShell: shell === POWERSHELL,
  index: 0,
  segments: [],
  nested: [],
  heredocs: [],
  // For each open parenthesis, whether it opens a `$(`:
  parens: [],
  // The words of the command around each open substitution:
  outer: [],
  tokens: [],
  word: '',
  hasWord: false,
  skipWord: false,
  isInBackticks: false,
  quote: '',
});


/**
 * Adds text to the word being read.
 * @param {object} state The state.
 * @param {string} text The text.
 */
export const append = (state, text) =>
{
  state.word += text;
  state.hasWord = true;
};


/**
 * Ends the word being read: it joins the segment, unless it is a redirect target.
 * @param {object} state The state.
 */
export const endWord = (state) =>
{
  if (!state.hasWord) return;
  if (!state.skipWord) state.tokens.push(state.word);

  state.skipWord = false;
  state.word = '';
  state.hasWord = false;
};


/**
 * Ends the word before a redirect. A number that touches a redirect is a descriptor, not an argument.
 * @param {object} state The state.
 */
export const endRedirectWord = (state) =>
{
  if (!state.syntax.descriptor.test(state.word))
  {
    endWord(state);
    return;
  }

  state.word = '';
  state.hasWord = false;
};


/**
 * Ends the segment being read. It is marked when it runs inside a substitution.
 * @param {object} state The state.
 */
export const endSegment = (state) =>
{
  endWord(state);
  state.skipWord = false;
  if (state.tokens.length) state.segments.push(Object.assign(state.tokens, { isSubstitution: state.outer.length > 0 }));

  state.tokens = [];
};


/**
 * Opens a substitution: the words so far wait for the command around it to go on after it.
 * @param {object} state The state.
 */
export const enterSubstitution = (state) =>
{
  endWord(state);
  state.outer.push(state.tokens);
  state.tokens = [];
};


/**
 * Closes a substitution: the command around it goes on with the words it had.
 * @param {object} state The state.
 */
export const leaveSubstitution = (state) =>
{
  state.tokens = state.outer.pop();
};


/**
 * Ends the run: closes the last segment, and the substitutions that were never closed.
 * @param {object} state The state.
 * @returns {{ segments: string[][], nested: object[] }} The segments, and the commands to read apart.
 */
export const finish = (state) =>
{
  endSegment(state);

  while (state.outer.length)
  {
    leaveSubstitution(state);
    endSegment(state);
  }

  return {
    segments: state.segments,
    nested: state.nested,
  };
};
