// The scripts the config expects in package.json.

import { readJsonOptional } from '../../shared/files.mjs';
import { code } from '../../shared/markdown.mjs';
import { CONFIG_LINK, PACKAGE_LINK } from '../links.mjs';


const NOT_A_LIST = `${code('expectedScripts')} in ${CONFIG_LINK} is not a list of script names.`;

const isScriptName = (name) => typeof name === 'string' && name !== '';

// The `expectedScripts` of the config, or null when it is not a list of script names. A missing key lists none:
const readExpectedScripts = (config) =>
{
  const { expectedScripts: expected = [] } = config.data;
  return Array.isArray(expected) && expected.every(isScriptName) ? expected : null;
};

// `config` is what `loadConfig` returns:
export const checkScripts = (config) =>
{
  const expected = readExpectedScripts(config);
  if (expected === null) return [NOT_A_LIST];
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
