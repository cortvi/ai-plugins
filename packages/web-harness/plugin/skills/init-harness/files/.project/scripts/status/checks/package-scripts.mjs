// The scripts the Machine gate expects in package.json.

import { code } from '../../shared/markdown.mjs';
import { PACKAGE_LINK } from '../links.mjs';


const EXPECTED_SCRIPTS = ['lint', 'lint:fix', 'typecheck', 'test', 'test:e2e'];


export const checkScripts = (text) =>
{
  try {
    const { scripts } = JSON.parse(text);
    return EXPECTED_SCRIPTS
      .filter((name) => !(name in (scripts ?? {})))
      .map((name) => `${PACKAGE_LINK} has no ${code(name)} script.`);
  }
  catch {
    return [`${PACKAGE_LINK} is not valid JSON.`];
  }
};
