import { BYPASS_NOTE, askOrDeny, getCwd, readInput, run } from '../shared/hook.mjs';
import { findProject, normalizePath } from '../shared/project.mjs';
import { getCommand, getShell } from '../shared/shell/input.mjs';
import { parseCommand } from '../shared/shell/parse.mjs';
import { commandName } from '../shared/shell/programs.mjs';
import { checkDato } from './datocms.mjs';
import { readProtected } from './protected.mjs';
import { checkSanity } from './sanity.mjs';


const APPROVE_NOTE = 'Approve only if the lead developer authorized this write.';
const INSTEAD_NOTE = 'Tell the developer, who runs the command themselves once the lead developer has authorized it.';
const TOOLS = new Map([
  ['sanity', 'sanity'],
  ['@sanity/cli', 'sanity'],
  ['datocms', 'datocms'],
  ['@datocms/cli', 'datocms'],
]);


// `node_modules/<package>/bin/`: the path a CLI is run by through `node`:
const BIN_PATH_PATTERN = /node_modules\/(@[^/]+\/[^/]+|[^/]+)\/bin\//;


// The tool name of a word: `npx sanity@latest`, `./node_modules/.bin/sanity` and `node_modules/sanity/bin/sanity.js` all name `sanity`.
const toolOf = (word) =>
{
  const binPackage = BIN_PATH_PATTERN.exec(normalizePath(word))?.[1];
  const name = binPackage ??(word.startsWith('@') ? word : commandName(word));

  return TOOLS.get(name.replace(/(?<=.)@[^@/]*$/, ''));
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

  const root = findProject(getCwd(input));
  if (!root) return;

  const protectedNames = readProtected(root);
  const reason = parseCommand(command, getShell(input)).map((segment) => checkSegment(segment, protectedNames)).find(Boolean);

  if (!reason) return;

  askOrDeny(input, {
    ask: `${reason} ${APPROVE_NOTE}`,
    deny: `${reason} ${BYPASS_NOTE} ${INSTEAD_NOTE}`,
  });
});
