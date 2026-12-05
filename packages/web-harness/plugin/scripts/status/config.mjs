// The config: `.project/config.json`, read once for the sections that use it.

import { readOptional } from '../shared/files.mjs';
import { CONFIG_PATH } from './constants.mjs';
import { CONFIG_LINK } from './links.mjs';


// The parsed config and the problems the Checks must report. A missing config, or one that is not valid JSON, holds nothing:
export const loadConfig = () =>
{
  const text = readOptional(CONFIG_PATH);
  if (text === null)
  {
    return {
      data: {},
      problems: [],
    };
  }

  try {
    return {
      data: JSON.parse(text) ?? {},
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
