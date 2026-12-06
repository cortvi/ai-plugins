import { execFileSync } from 'node:child_process';


// Bytes:
const GIT_MAX_BUFFER = 64 * 1024 * 1024;


// Runs git, in `cwd` or the process folder, and throws when it fails. `core.quotepath=false` keeps git from quoting
// non-ASCII paths in what it lists; `LC_ALL=C` forces messages to English so callers can match them:
export const git = (args, cwd) => execFileSync('git', ['-c', 'core.quotepath=false', ...args], {
  cwd,
  encoding: 'utf8',
  env: { ...process.env, LC_ALL: 'C' },
  maxBuffer: GIT_MAX_BUFFER,
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
});

// Null when git fails:
export const tryGit = (args, cwd) =>
{
  try {
    return git(args, cwd);
  }
  catch {
    return null;
  }
};
