// The scripts the stack plan expects in package.json.

import { readOptional } from '../../shared/files.mjs';
import { code } from '../../shared/markdown.mjs';
import { readApproval } from '../approval.mjs';
import { STACK_PATH } from '../constants.mjs';
import { PACKAGE_LINK, STACK_LINK } from '../links.mjs';
import { readSections } from '../records.mjs';


const EXPECTED_SECTION = 'Expected scripts';
// A bullet of that section: the script name in backticks:
const EXPECTED_SCRIPT = /^\s*[-*+]\s+`([^`]+)`/;


// The names the stack plan lists under `## Expected scripts`; an empty or missing section lists none:
const readExpectedScripts = (body) => (readSections(body).get(EXPECTED_SECTION) ?? []).map((line) => line.match(EXPECTED_SCRIPT)?.[1]).filter(Boolean);

// The check runs only once the lead developer approved the stack plan. `config` is what `loadConfig` returns:
export const checkScripts = (config) =>
{
  const stack = readApproval(STACK_PATH, STACK_LINK, config);
  if (stack === null || stack.problem !== null) return [];

  const expected = readExpectedScripts(stack.body);
  if (expected.length === 0) return [];

  const text = readOptional('package.json');
  if (text === null) return ['No package.json at the project root.'];

  try {
    const { scripts } = JSON.parse(text);
    return expected
      .filter((name) => !(name in (scripts ?? {})))
      .map((name) => `${PACKAGE_LINK} has no ${code(name)} script.`);
  }
  catch {
    return [`${PACKAGE_LINK} is not valid JSON.`];
  }
};
