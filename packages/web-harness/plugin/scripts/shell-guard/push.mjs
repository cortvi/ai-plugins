import { git } from '../lib/project.mjs';
import { GLOB_PATTERN } from './glob.mjs';
import { parsePush, withoutTags } from './push-args.mjs';


const REMOTE_HEAD = 'refs/remotes/origin/HEAD';
// Always protected, next to the branch `origin/HEAD` points to:
const PROTECTED_BRANCHES = ['main', 'dev'];
// Git's alias for `HEAD` is `@`:
const HEAD_REFS = ['HEAD', '@'];
// A variable, a substitution or a brace expansion in a word: its value is not known here:
const EXPANSION_PATTERN = /[${`]/;

const REASONS = {
  force: 'git push is blocked: force pushes are never allowed. Push normally; if the remote has moved, tell the developer.',
  delete: 'git push is blocked: deleting remote branches or tags is never allowed. Tell the developer.',
  default: 'git push is blocked: main, dev and the default branch are never pushed to. Push the working branch instead and let the pull request bring it in.',
  unknown: 'git push is blocked: git cannot tell which branch it would push (detached HEAD, a directory change before it, a failed lookup, or a variable, substitution or brace expansion in the branch name). Name the branch: git push origin <branch>.',
};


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
  if (EXPANSION_PATTERN.test(refspec)) return REASONS.unknown;

  // `HEAD` (or `@`) alone is the current branch; `<src>:HEAD` is the remote's own HEAD, its default branch:
  const isHead = HEAD_REFS.includes(destination);
  if (isHead && colon !== -1) return REASONS.default;

  const branch = isHead ? resolveCurrent() : toBranch(destination);
  if (branch === null) return REASONS.unknown;

  return protectedBranches.includes(branch) ? REASONS.default : null;
};


/**
 * The reason a push is refused, or null.
 * @param {{ rest: string[], location: string[] }} parsed The `git` command, as `parseGit` read it.
 * @param {string} cwd The hook input's `cwd`.
 * @param {boolean} hasDirectoryChange Whether the command line changes the folder.
 * @returns {string | null} The reason.
 */
export const checkPush = ({ rest, location }, cwd, hasDirectoryChange) =>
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
