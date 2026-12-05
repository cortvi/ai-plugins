import { existsSync } from 'node:fs';
import { PLUGIN_DIR, PROJECT_DIR } from './constants.mjs';
import { tryGit } from './git.mjs';


// How a script of this folder is run from the project root; `name` is its folder:
export const scriptCommand = (name) => `node ${PLUGIN_DIR}/scripts/${name}/index.mjs`;

export const fail = (name, message) =>
{
  console.error(`${name}: ${message}`);
  process.exit(1);
};

// Only a git root with .project/ qualifies:
export const requireProjectRoot = (name) =>
{
  const prefix = tryGit(['rev-parse', '--show-prefix']);
  if (prefix === null) fail(name, `not inside a git repository. Run it from the project root: ${scriptCommand(name)}`);
  if (prefix.trim() !== '') fail(name, `not at the git root. Run it from the project root: ${scriptCommand(name)}`);
  if (!existsSync(PROJECT_DIR)) fail(name, `no ${PROJECT_DIR}/ folder here. Run /web-harness:init-harness first.`);
};
