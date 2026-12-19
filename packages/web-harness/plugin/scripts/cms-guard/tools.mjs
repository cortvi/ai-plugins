import { checkDato } from './datocms.mjs';
import { checkSanity } from './sanity.mjs';


// The flags of each CLI that take their value as the next word, so it isn't read as a positional argument. A flag counts
// for its own CLI only: one that takes a value in Sanity must not shift the positionals of a Dato command.
const SANITY_VALUE_FLAGS = new Set([
  '-p', '--project', '--project-id', '-d', '--dataset', '-t', '--token', '--visibility', '--embeddings-projection',
  '--attach', '--limit', '--offset', '--asset-concurrency', '--mode', '--types', '-X', '--method', '-H', '--header',
  '-f', '--raw-field', '-F', '--field', '--input', '--concurrency',
]);
const DATO_VALUE_FLAGS = new Set([
  '--source', '--destination', '--data', '--migrations-dir', '--migrations-model', '--migrations-tsconfig',
  '--api-token', '--config-file', '--profile', '--log-level', '--log-mode', '--base-url', '-e', '--environment', '--params', '--timeout',
]);

// The CMS CLIs the guard knows: the names a command word calls one by (the package name too), the flags of it that take
// a value, and the check that gives the reason one of its commands is refused:
const TOOLS = [
  {
    names: ['sanity', '@sanity/cli'],
    valueFlags: SANITY_VALUE_FLAGS,
    check: checkSanity,
  },
  {
    names: ['datocms', '@datocms/cli'],
    valueFlags: DATO_VALUE_FLAGS,
    check: checkDato,
  },
];

// Tells commands that name no CMS CLI apart, before anything costs more than a pattern test:
export const MENTIONS_TOOL = new RegExp(TOOLS.flatMap((tool) => tool.names).join('|'), 'i');


/**
 * Finds the CMS CLI a program name stands for.
 * @param {string} name The program name, as `programsOf` gives it with `packages: true`.
 * @returns {{ names: string[], valueFlags: Set<string>, check: Function } | undefined} The CLI, or undefined.
 */
export const findTool = (name) => TOOLS.find((tool) => tool.names.includes(name));
