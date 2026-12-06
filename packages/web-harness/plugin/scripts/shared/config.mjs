// The config: `.project/config.json`.

import { CONFIG_PATH } from './constants.mjs';
import { readJsonOptional } from './files.mjs';


// The parsed config of the project at `root`, and whether the file is valid JSON. A missing config, or one that is not valid JSON, holds nothing:
export const readConfig = (root) =>
{
  try {
    return {
      data: readJsonOptional(`${root}/${CONFIG_PATH}`) ?? {},
      valid: true,
    };
  }
  catch {
    return {
      data: {},
      valid: false,
    };
  }
};

// Whether the config's `data` names a tech lead: change work waits for one:
export const hasTechLead = ({ techLead }) => typeof techLead === 'string' && techLead.trim() !== '';
