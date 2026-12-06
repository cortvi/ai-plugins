// The config: `.project/config.json`, read once for the sections that use it.

import { readJsonOptional } from '../shared/files.mjs';
import { CONFIG_PATH } from './constants.mjs';
import { CONFIG_LINK } from './links.mjs';


// The parsed config of the project at  and the problems the Checks must report. A missing config, or one that is not valid JSON, holds nothing:
export const loadConfig = (root) =>
{
  try {
    return {
      data: readJsonOptional(`${root}/${CONFIG_PATH}`) ?? {},
      problems: [],
    };
  }
  catch {
    return {
      data: {},
      problems: [`${CONFIG_LINK} is not valid JSON.`],
    };
  }
};
