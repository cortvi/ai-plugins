// The tech lead and the lead developer the config names.

import { readPeople } from '../../shared/config.mjs';
import { code } from '../../shared/markdown.mjs';
import { CONFIG_LINK } from '../links.mjs';


const KEYS = ['techLead', 'leadDeveloper'];

// `config` is what `loadConfig` returns. A key that is not a list of git emails names nobody and is reported; a missing key is not,
// as the Kickoff section already says it names nobody:
export const checkPeople = (config) => KEYS
  .filter((key) => readPeople(config.data, key) === null)
  .map((key) => `${code(key)} in ${CONFIG_LINK} is not a list of git emails.`);
