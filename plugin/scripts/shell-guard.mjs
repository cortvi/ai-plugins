import { deny, getCwd, git, readInput, run } from './lib.mjs';
import { commandName, getCommand, parseCommand } from './shell.mjs';


// Git global options that take their value as the next word:
const GIT_VALUE_OPTIONS = new Set(['-c', '-C', '--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env', '--attr-source']);
// The ones that choose the repo, so the branch lookups must repeat them:
const GIT_LOCATION_OPTIONS = new Set(['-C', '--git-dir', '--work-tree']);
const GIT_LOCATION_PREFIXES = ['--git-dir=', '--work-tree='];
const DIRECTORY_COMMANDS = new Set(['cd', 'chdir', 'pushd', 'popd', 'set-location', 'sl']);
const ENV_GLOB_PATTERN = /^\.env[*?[]/;
const ENV_EXAMPLE = '.env.example';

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
const REMOTE_HEAD = 'refs/remotes/origin/HEAD';
// Always protected, next to the branch `origin/HEAD` points to:
const PROTECTED_BRANCHES = ['main', 'dev'];
// Git's alias for `HEAD` is `@`:
const HEAD_REFS = ['HEAD', '@'];
const GLOB_PATTERN = /[*?[]/;

const REASONS = {
  force: 'git push is blocked: force pushes are never allowed. Push normally; if the remote has moved, tell the developer.',
  delete: 'git push is blocked: deleting remote branches or tags is never allowed. Tell the developer.',
  default: 'git push is blocked: main, dev and the default branch are never pushed to. Push the working branch instead and let the pull request bring it in.',
  unknown: 'git push is blocked: git cannot tell which branch it would push (detached HEAD, a directory change before it, or a failed lookup). Name the branch: git push origin <branch>.',
};
const ENV_REASON = 'Reading .env files through the shell is blocked. Ask the developer for the value, or read .env.example for the variable names.';


// Skips git's global options and finds the `push` subcommand. Gives its arguments and the global options
// that choose the repo, or null when the subcommand is something else:
const findPush = (args) =>
{
  const location = [];
  let index = 0;
  while (index < args.length && args[index].startsWith('-'))
  {
    const word = args[index];

    if (GIT_LOCATION_OPTIONS.has(word)) location.push(word, args[index + 1] ?? '');
    if (GIT_LOCATION_PREFIXES.some((prefix) => word.startsWith(prefix))) location.push(word);

    index += GIT_VALUE_OPTIONS.has(word) ? 2 : 1;
  }

  return args[index] === 'push' ? { rest: args.slice(index + 1), location } : null;
};


// Sorts the words after `push` into the risks its options carry and the refspecs:
const parsePush = (args) =>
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


// `tag <name>` pushes a tag; the pair is not a branch refspec:
const withoutTags = (refspecs) => refspecs.filter((refspec, index) => refspec !== 'tag' && refspecs[index - 1] !== 'tag');


// `main`, `dev` and the branch that `origin/HEAD` points to, when it is set:
const getProtectedBranches = (gitArgs, cwd) =>
{
  try {
    const defaultBranch = git([...gitArgs, 'symbolic-ref', '--short', REMOTE_HEAD], cwd).trim().replace(/^origin\//, '');

    return [...new Set([...PROTECTED_BRANCHES, defaultBranch])];
  }
  catch {
    return PROTECTED_BRANCHES;
  }
};


// Null when git cannot say: a detached HEAD, not a repo, or a `cd` in the command line moved the folder:
const getCurrentBranch = (gitArgs, cwd, hasDirectoryChange) =>
{
  if (hasDirectoryChange) return null;

  try {
    return git([...gitArgs, 'symbolic-ref', '--short', '-q', 'HEAD'], cwd).trim() || null;
  }
  catch {
    return null;
  }
};


const toBranch = (ref) => ref.replace(/^(refs\/)?heads\//, '');


// The reason one refspec is refused, or null. `resolveCurrent` gives the current branch when asked:
const checkRefspec = (refspec, protectedBranches, resolveCurrent) =>
{
  if (refspec.startsWith('+')) return REASONS.force;

  const colon = refspec.indexOf(':');
  const source = colon === -1 ? refspec : refspec.slice(0, colon);
  const destination = colon === -1 ? refspec : refspec.slice(colon + 1) || source;

  if (colon !== -1 && source === '') return REASONS.delete;
  if (GLOB_PATTERN.test(destination)) return REASONS.default;

  // `HEAD` (or `@`) alone is the current branch; `<src>:HEAD` is the remote's own HEAD, its default branch:
  const isHead = HEAD_REFS.includes(destination);
  if (isHead && colon !== -1) return REASONS.default;

  const branch = isHead ? resolveCurrent() : toBranch(destination);
  if (branch === null) return REASONS.unknown;

  return protectedBranches.includes(branch) ? REASONS.default : null;
};


// The reason a push is refused, or null:
const checkPush = ({ rest, location }, cwd, hasDirectoryChange) =>
{
  const { risks, refspecs: allRefspecs } = parsePush(rest);
  if (risks.has('force')) return REASONS.force;
  if (risks.has('delete')) return REASONS.delete;
  if (risks.has('default')) return REASONS.default;

  const protectedBranches = getProtectedBranches(location, cwd);
  let current;
  const resolveCurrent = () =>
  {
    current ??= getCurrentBranch(location, cwd, hasDirectoryChange);

    return current;
  };

  // A push with no refspec sends the current branch:
  if (allRefspecs.length === 0) return checkRefspec('HEAD', protectedBranches, resolveCurrent);

  return withoutTags(allRefspecs).map((refspec) => checkRefspec(refspec, protectedBranches, resolveCurrent)).find(Boolean) ?? null;
};


// A word names an env file when its last path part is `.env`, `.env.*` or a glob that can match them:
const isEnvFile = (word) =>
{
  // `--env-file=.env` carries the path after the equals sign:
  return [word, word.split('=').pop()].some((candidate) =>
  {
    const name = candidate.split(/[\\/]/).pop().toLowerCase();
    if (name === ENV_EXAMPLE) return false;

    return name === '.env' || name.startsWith('.env.') || ENV_GLOB_PATTERN.test(name);
  });
};


const checkSegment = (segment, cwd, hasDirectoryChange) =>
{
  for (const [index, word] of segment.entries())
  {
    if (commandName(word) !== 'git') continue;

    const push = findPush(segment.slice(index + 1));
    const reason = push && checkPush(push, cwd, hasDirectoryChange);
    if (reason) return reason;
  }

  return segment.some(isEnvFile) ? ENV_REASON : null;
};


run(async () =>
{
  const input = await readInput();
  const cwd = getCwd(input);
  const segments = parseCommand(getCommand(input));
  const hasDirectoryChange = segments.some(([first]) => DIRECTORY_COMMANDS.has(commandName(first)));
  const reason = segments.map((segment) => checkSegment(segment, cwd, hasDirectoryChange)).find(Boolean);

  if (reason) deny(reason);
});
