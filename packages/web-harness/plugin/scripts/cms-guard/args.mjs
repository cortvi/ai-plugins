// Flags that take their value as the next word, so it isn't read as a positional argument:
const VALUE_FLAGS = new Set([
  '-p', '--project', '--project-id', '-d', '--dataset', '-t', '--token', '--visibility', '--embeddings-projection',
  '--attach', '--limit', '--offset', '--asset-concurrency', '--mode', '--types', '-X', '--method', '-H', '--header',
  '-f', '--raw-field', '-F', '--field', '--input', '--concurrency',
  '--source', '--destination', '--data', '--migrations-dir', '--migrations-model', '--migrations-tsconfig',
  '--api-token', '--config-file', '--profile', '--log-level', '--log-mode', '--base-url', '-e', '--environment', '--params', '--timeout',
]);


/**
 * Splits arguments into positionals and flags (`--dataset=x` and `--dataset x` both give `dataset`).
 * @param {string[]} args The words after the CLI name.
 * @returns {{ positionals: string[], flags: Map<string, string | true> }} The parts.
 */
export const parseArgs = (args) =>
{
  const positionals = [];
  const flags = new Map();

  for (let index = 0; index < args.length; index++)
  {
    const arg = args[index];
    if (!arg.startsWith('-'))
    {
      positionals.push(arg);
      continue;
    }

    const [name, ...inline] = arg.split('=');
    const key = name.replace(/^-+/, '');

    // `--flag=value`:
    if (inline.length)
    {
      flags.set(key, inline.join('='));
      continue;
    }

    // `--flag value`, or a flag without a value:
    const hasNext = VALUE_FLAGS.has(name) && index + 1 < args.length;
    flags.set(key, hasNext ? args[index + 1] : true);
    if (hasNext) index++;
  }

  return { positionals, flags };
};


/**
 * Gives the first of some flags that has a string value.
 * @param {Map<string, string | true>} flags The flags, as `parseArgs` gives them.
 * @param {string[]} names The flag names, without dashes.
 * @returns {string | null} The value, or null.
 */
export const flagValue = (flags, ...names) =>
{
  const value = names.map((name) => flags.get(name)).find((candidate) => typeof candidate === 'string');

  return value ?? null;
};
