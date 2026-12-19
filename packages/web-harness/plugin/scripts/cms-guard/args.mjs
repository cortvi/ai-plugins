/**
 * Splits arguments into positionals and flags (`--dataset=x` and `--dataset x` both give `dataset`).
 * @param {string[]} args The words after the CLI name.
 * @param {Set<string>} valueFlags The flags of that CLI that take their value as the next word, so it isn't read as a positional argument.
 * @returns {{ positionals: string[], flags: Map<string, string | true> }} The parts.
 */
export const parseArgs = (args, valueFlags) =>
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
    const hasNext = valueFlags.has(name) && index + 1 < args.length;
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
