import { flagValue, parseArgs } from './args.mjs';
import { checkTargets } from './protected.mjs';


const SANITY_ALIAS_ACTIONS = ['create', 'delete', 'link', 'unlink'];


/**
 * Gives the reason a `sanity` command is refused, or null.
 * @param {string[]} args The words after `sanity`.
 * @param {string[]} protectedNames The protected names, lowercase.
 * @param {Set<string>} valueFlags The flags of `sanity` that take a value.
 * @returns {string | null} The reason.
 */
export const checkSanity = (args, protectedNames, valueFlags) =>
{
  // Words after `--` belong to the script that `exec` runs, not to Sanity:
  const cut = args.indexOf('--');
  const { positionals, flags } = parseArgs(cut === -1 ? args : args.slice(0, cut), valueFlags);
  const [topic, sub, third, fourth] = positionals;
  const dataset = flagValue(flags, 'd', 'dataset');
  const check = (label, targets) => checkTargets(`sanity ${label}`, targets, protectedNames);

  if (topic === 'dataset' || topic === 'datasets')
  {
    if (sub === 'create' || sub === 'delete') return check(`datasets ${sub}`, [dataset ?? third]);
    if (sub === 'import') return check('datasets import', [dataset ?? fourth]);
    if (sub === 'copy') return check('datasets copy', [fourth]);
    if (sub === 'alias' && SANITY_ALIAS_ACTIONS.includes(third)) return check(`datasets alias ${third}`, positionals.slice(3));
    if (sub === 'visibility' && third === 'set') return check('datasets visibility set', [fourth]);
  }

  if (topic === 'documents' && (sub === 'create' || sub === 'delete')) return check(`documents ${sub}`, [dataset]);
  if ((topic === 'migration' || topic === 'migrations') && sub === 'run' && flags.has('no-dry-run')) return check('migrations run --no-dry-run', [dataset]);
  if (topic === 'exec' && flags.has('with-user-token')) return check('exec --with-user-token', [dataset]);
  if (topic !== 'api') return null;

  // `sanity api`: a body (`--input`, `-f`, `-F`) makes it a POST, and the endpoint may carry the dataset:
  const method = flagValue(flags, 'X', 'method');
  const hasBody = ['input', 'f', 'raw-field', 'F', 'field'].some((name) => flags.has(name));
  const isMutation = /data\/mutate/.test(sub ?? '');
  const isWrite = (method !== null && method.toUpperCase() !== 'GET') || hasBody || isMutation;
  if (!isWrite) return null;

  const inPath = /data\/[a-z]+\/([^/?\s{}$]+)/i.exec(sub ?? '')?.[1];

  return check('api', [dataset ?? inPath]);
};
