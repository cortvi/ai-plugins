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

// The people the config's `data` lists under `key` (`techLead`, `leadDeveloper`): their git emails, trimmed, with the blank ones left out.
// null when the value is not a list of strings; a missing key lists nobody:
export const readPeople = (data, key) =>
{
  const { [key]: people = [] } = data;
  if (!Array.isArray(people) || !people.every((email) => typeof email === 'string')) return null;

  return people.map((email) => email.trim()).filter(Boolean);
};

// Whether the config's `data` names a tech lead: change work waits for one:
export const hasTechLead = (data) => (readPeople(data, 'techLead') ?? []).length > 0;
