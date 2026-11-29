import { PROJECT_DIR, ask, deny, findRoot, getCwd, hasProject, normalizePath, readInput, readJson, run } from './lib.mjs';
import { commandName, getCommand, getShell, parseCommand } from './shell.mjs';


const DEFAULT_PROTECTED = ['production', 'main'];
const BYPASS_MODE = 'bypassPermissions';
const ASK_HINT = 'Approve only if the lead developer authorized this write.';
const DENY_HINT = 'It is blocked because this session skips permission prompts. Do not retry it: tell the developer, who runs the command themselves once the lead developer has authorized it.';
const PROMOTE_REASON = '`datocms environments:promote` makes an environment the primary one, which is a production write whatever the environment is called.';
const TOOLS = new Map([
  ['sanity', 'sanity'],
  ['@sanity/cli', 'sanity'],
  ['datocms', 'datocms'],
  ['@datocms/cli', 'datocms'],
]);

// Flags that take their value as the next word, so it isn't read as a positional argument:
const VALUE_FLAGS = new Set([
  '-p', '--project', '--project-id', '-d', '--dataset', '-t', '--token', '--visibility', '--embeddings-projection',
  '--attach', '--limit', '--offset', '--asset-concurrency', '--mode', '--types', '-X', '--method', '-H', '--header',
  '-f', '--raw-field', '-F', '--field', '--input', '--concurrency',
  '--source', '--destination', '--data', '--migrations-dir', '--migrations-model', '--migrations-tsconfig',
  '--api-token', '--config-file', '--profile', '--log-level', '--log-mode', '--base-url', '-e', '--environment', '--params', '--timeout',
]);

const EXPANSION_PATTERN = /[$`]/;

// `node_modules/<package>/bin/`: the path a CLI is run by through `node`:
const BIN_PATH_PATTERN = /node_modules\/(@[^/]+\/[^/]+|[^/]+)\/bin\//;


// The tool name of a word: `npx sanity@latest`, `./node_modules/.bin/sanity` and `node_modules/sanity/bin/sanity.js` all name `sanity`.
const toolOf = (word) =>
{
  const binPackage = BIN_PATH_PATTERN.exec(normalizePath(word))?.[1];
  const name = binPackage ??(word.startsWith('@') ? word : commandName(word));

  return TOOLS.get(name.replace(/(?<=.)@[^@/]*$/, ''));
};


// Splits arguments into positionals and flags (`--dataset=x` and `--dataset x` both give `dataset`).
const parseArgs = (args) =>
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


const flagValue = (flags, ...names) =>
{
  const value = names.map((name) => flags.get(name)).find((candidate) => typeof candidate === 'string');

  return value ?? null;
};


// Dataset and environment names are compared lowercase; a leading `~` marks a Sanity alias.
const toName = (value) => value.toLowerCase().replace(/^~/, '');


// Gives what the write does when it names no target, or a protected one. A name that holds a variable or a substitution names none:
const checkTargets = (command, targets, protectedNames) =>
{
  const names = targets.filter((target) => typeof target === 'string' && target !== '' && !EXPANSION_PATTERN.test(target)).map(toName);
  const list = protectedNames.join(', ');

  if (!names.length) return `\`${command}\` writes to the CMS without naming a dataset or environment, which counts as protected (protected: ${list}).`;

  const hit = names.find((name) => protectedNames.includes(name));
  if (hit) return `\`${command}\` writes to the protected "${hit}" (protected: ${list}).`;

  return null;
};


const SANITY_ALIAS_ACTIONS = ['create', 'delete', 'link', 'unlink'];


const checkSanity = (args, protectedNames) =>
{
  // Words after `--` belong to the script that `exec` runs, not to Sanity:
  const cut = args.indexOf('--');
  const { positionals, flags } = parseArgs(cut === -1 ? args : args.slice(0, cut));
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


// Dato commands are `topic:command`, or `topic command` when the topic separator is a space.
const splitDatoCommand = (positionals) =>
{
  if (positionals[0]?.includes(':')) return [positionals[0], positionals.slice(1)];

  return [positionals.slice(0, 2).join(':'), positionals.slice(2)];
};


const checkDato = (args, protectedNames) =>
{
  const { positionals, flags } = parseArgs(args);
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


const readProtected = (root) =>
{
  let config;
  try {
    config = readJson(`${root}/${PROJECT_DIR}/config.json`);
  }
  catch (error) {
    if (error.code === 'ENOENT') return DEFAULT_PROTECTED;

    throw error;
  }

  const names = config.protectedDatasets ?? DEFAULT_PROTECTED;
  const isValid = Array.isArray(names) && names.every((name) => typeof name === 'string');
  if (!isValid) throw new Error('.project/config.json: protectedDatasets must be an array of strings');

  return names.map(toName);
};


const checkSegment = (segment, protectedNames) =>
{
  const reasons = segment.map((word, index) =>
  {
    const tool = toolOf(word);
    if (!tool) return null;

    const args = segment.slice(index + 1);

    return tool === 'sanity' ? checkSanity(args, protectedNames) : checkDato(args, protectedNames);
  });

  return reasons.find(Boolean) ?? null;
};


run(async () =>
{
  const input = await readInput();
  const command = getCommand(input);

  // Most commands have nothing to do with a CMS; skip the git call for them:
  if (!/sanity|datocms/i.test(command)) return;

  const root = findRoot(getCwd(input));
  if (!root || !hasProject(root)) return;

  const protectedNames = readProtected(root);
  const reason = parseCommand(command, getShell(input)).map((segment) => checkSegment(segment, protectedNames)).find(Boolean);

  if (!reason) return;

  // A permission prompt can't stop the write when the session skips prompts:
  if (input.permission_mode === BYPASS_MODE) deny(`${reason} ${DENY_HINT}`);
  else ask(`${reason} ${ASK_HINT}`);
});
