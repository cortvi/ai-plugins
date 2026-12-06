// The scripts the stack plan expects in package.json.

import { readJsonOptional } from '../../shared/files.mjs';
import { code } from '../../shared/markdown.mjs';
import { PACKAGE_LINK } from '../links.mjs';
import { readSections } from '../records.mjs';


const EXPECTED_SECTION = 'Expected scripts';
// A bullet of that section: the script name in backticks:
const EXPECTED_SCRIPT = /^\s*[-*+]\s+`([^`]+)`/;


// The names the stack plan lists under `## Expected scripts`; an empty or missing section lists none:
const readExpectedScripts = (body) => (readSections(body).get(EXPECTED_SECTION) ?? []).map((line) => line.match(EXPECTED_SCRIPT)?.[1]).filter(Boolean);

// The check runs only once the lead developer approved the stack plan. `stack` is what `readApproval` returns for it:
export const checkScripts = (stack) =>
{
  if (stack?.state !== 'approved') return [];

  const expected = readExpectedScripts(stack.body);
  if (expected.length === 0) return [];

  try {
    const manifest = readJsonOptional('package.json');
    if (manifest === null) return ['No package.json at the project root.'];

    const { scripts } = manifest;
    return expected
      .filter((name) => !(name in (scripts ?? {})))
      .map((name) => `${PACKAGE_LINK} has no ${code(name)} script.`);
  }
  catch {
    return [`${PACKAGE_LINK} is not valid JSON.`];
  }
};
