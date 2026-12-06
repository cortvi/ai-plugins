// The config: `.project/config.json`, read once for the sections that use it.

import { readConfig } from '../shared/config.mjs';
import { CONFIG_LINK } from './links.mjs';


// The parsed config of the project at `root` and the problems the Checks must report:
export const loadConfig = (root) =>
{
  const { data, valid } = readConfig(root);

  return {
    data,
    problems: valid ? [] : [`${CONFIG_LINK} is not valid JSON.`],
  };
};
