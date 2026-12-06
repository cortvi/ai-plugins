const EXIT_FAILURE = 2;


/**
 * Runs a hook's main function. Any error, uncaught ones included, goes to stderr and exits 2, so the hook fails closed.
 * @param {() => Promise<void> | void} main The hook body.
 * @returns {Promise<void>} Resolves when the hook body is done.
 */
export const run = async (main) =>
{
  const fail = (error) =>
  {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`web-harness hook error: ${message}\n`, () => process.exit(EXIT_FAILURE));
  };

  process.on('uncaughtException', fail);
  process.on('unhandledRejection', fail);

  try {
    await main();
  }
  catch (error) {
    fail(error);
  }
};


/**
 * Reads and parses the hook JSON from stdin.
 * @returns {Promise<object>} The hook input.
 */
export const readInput = async () =>
{
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);

  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (typeof input !== 'object' || input === null) throw new Error('The hook input is not a JSON object');

  return input;
};


/**
 * Gives the working directory of a hook input.
 * @param {object} input The hook input.
 * @returns {string} Its `cwd`, or the process one when missing.
 */
export const getCwd = (input) => input.cwd ?? process.cwd();


/**
 * Writes a hook's JSON output to stdout.
 * @param {object} output The output object.
 */
export const emit = (output) =>
{
  process.stdout.write(JSON.stringify(output));
};


const decide = (permissionDecision, permissionDecisionReason) =>
{
  emit({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision,
      permissionDecisionReason,
    },
  });
};


/**
 * Denies a tool call through the PreToolUse JSON output.
 * @param {string} reason The reason, shown to Claude.
 */
export const deny = (reason) => decide('deny', reason);


/**
 * Sends a tool call to the user's permission prompt through the PreToolUse JSON output.
 * @param {string} reason The reason, shown to the user in the prompt.
 */
export const ask = (reason) => decide('ask', reason);


const BYPASS_MODE = 'bypassPermissions';
const BYPASS_NOTE = 'It is blocked because this session skips permission prompts. Do not retry it:';


/**
 * Asks the user about a tool call, or denies it when the session skips permission prompts, as a prompt can't stop it then.
 * @param {object} input The hook input.
 * @param {string} reason Why the call needs the lead developer's authorization.
 * @param {{ approve: string, instead: string }} hints What the prompt tells the user to check (`approve`), and what Claude does instead of retrying a denied call (`instead`).
 */
export const askOrDeny = (input, reason, { approve, instead }) =>
{
  if (input.permission_mode === BYPASS_MODE) deny(`${reason} ${BYPASS_NOTE} ${instead}`);
  else ask(`${reason} ${approve}`);
};
