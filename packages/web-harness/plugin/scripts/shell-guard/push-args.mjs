// The `git push` options that matter, by what they do. Git accepts any unambiguous prefix of a long option, so a
// word that is a prefix of one of these counts as it (an ambiguous prefix makes git fail, which is harmless):
const PUSH_RISKS = new Map([
  ['force', 'force'],
  ['force-with-lease', 'force'],
  ['force-if-includes', 'force'],
  ['delete', 'delete'],
  ['prune', 'delete'],
  ['all', 'default'],
  ['branches', 'default'],
  ['mirror', 'default'],
]);
// Options that take their value as the next word, long and short:
const PUSH_VALUE_OPTIONS = ['repo', 'push-option', 'receive-pack', 'exec'];
const PUSH_SHORT_VALUE_OPTION = 'o';


/**
 * Sorts the words after `push` into the risks its options carry and the refspecs.
 * @param {string[]} args The words after `push`.
 * @returns {{ risks: Set<string>, refspecs: string[] }} The risks of the options, and the refspecs.
 */
export const parsePush = (args) =>
{
  const risks = new Set();
  const positionals = [];
  let hasRepo = false;
  let isOptionsEnd = false;

  for (let index = 0; index < args.length; index++)
  {
    const word = args[index];

    if (isOptionsEnd || !word.startsWith('-') || word === '-')
    {
      positionals.push(word);
      continue;
    }

    if (word === '--')
    {
      isOptionsEnd = true;
      continue;
    }

    if (word.startsWith('--'))
    {
      const [name, ...value] = word.slice(2).split('=');
      for (const [option, risk] of PUSH_RISKS) if (option.startsWith(name)) risks.add(risk);

      if (PUSH_VALUE_OPTIONS.some((option) => option.startsWith(name)))
      {
        hasRepo ||= 'repo'.startsWith(name);
        if (value.length === 0) index++;
      }

      continue;
    }

    // Short options in a bundle (`-fu`); `-o` takes the rest of the word, or the next word, as its value:
    const flags = word.slice(1);
    for (const [position, flag] of [...flags].entries())
    {
      if (flag === 'f') risks.add('force');
      if (flag === 'd') risks.add('delete');
      if (flag !== PUSH_SHORT_VALUE_OPTION) continue;

      if (position === flags.length - 1) index++;
      break;
    }
  }

  return {
    risks,
    // The first positional is the remote, unless `--repo` named it:
    refspecs: hasRepo ? positionals : positionals.slice(1),
  };
};


/**
 * `tag <name>` pushes a tag; the pair is not a branch refspec.
 * @param {string[]} refspecs The refspecs.
 * @returns {string[]} The refspecs that are branches.
 */
export const withoutTags = (refspecs) => refspecs.filter((refspec, index) => refspec !== 'tag' && refspecs[index - 1] !== 'tag');
