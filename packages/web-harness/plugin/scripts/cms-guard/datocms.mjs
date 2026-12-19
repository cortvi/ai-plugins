import { flagValue, parseArgs } from './args.mjs';
import { checkTargets } from './protected.mjs';


const PROMOTE_REASON = '`datocms environments:promote` makes an environment the primary one, which is a production write whatever the environment is called.';


// Dato commands are `topic:command`, or `topic command` when the topic separator is a space.
const splitDatoCommand = (positionals) =>
{
  if (positionals[0]?.includes(':')) return [positionals[0], positionals.slice(1)];

  return [positionals.slice(0, 2).join(':'), positionals.slice(2)];
};


/**
 * Gives the reason a `datocms` command is refused, or null.
 * @param {string[]} args The words after `datocms`.
 * @param {string[]} protectedNames The protected names, lowercase.
 * @param {Set<string>} valueFlags The flags of `datocms` that take a value.
 * @returns {string | null} The reason.
 */
export const checkDato = (args, protectedNames, valueFlags) =>
{
  const { positionals, flags } = parseArgs(args, valueFlags);
  const [command, rest] = splitDatoCommand(positionals);
  const check = (targets) => checkTargets(`datocms ${command}`, targets, protectedNames);

  if (command === 'migrations:run' && (flags.has('in-place') || flags.has('allow-primary'))) return check([flagValue(flags, 'source')]);
  if (['environments:destroy', 'environments:rename'].includes(command)) return check(rest);
  if (command === 'environments:fork') return check([rest[1]]);

  // Promoting makes any environment the primary one, whatever its name:
  if (command === 'environments:promote') return PROMOTE_REASON;

  // These name no environment at all, so they always count as protected:
  if (['maintenance:on', 'maintenance:off', 'cma:call', 'cma:script'].includes(command)) return check([]);

  return null;
};
