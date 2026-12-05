import { execFileSync } from 'node:child_process';


// Bytes:
const GIT_MAX_BUFFER = 64 * 1024 * 1024;

// `core.quotepath=false` keeps git from quoting non-ASCII paths in what it lists. Null when git fails:
export const tryGit = (args) =>
{
  try {
    return execFileSync('git', ['-c', 'core.quotepath=false', ...args], {
      encoding: 'utf8',
      maxBuffer: GIT_MAX_BUFFER,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  }
  catch {
    return null;
  }
};
