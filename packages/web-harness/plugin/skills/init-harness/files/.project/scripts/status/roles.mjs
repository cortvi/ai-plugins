// Roles: the `roles` of the config, `{ roleType, identifier }` entries that a question or assumption can be addressed to.

import { readOptional } from '../shared/files.mjs';
import { code } from '../shared/markdown.mjs';
import { byText } from '../shared/sort.mjs';
import { CONFIG_PATH } from './constants.mjs';
import { CONFIG_LINK } from './links.mjs';


// Case-insensitive first, so `jane@example.com` comes before `Joe`:
const byIdentifier = (a, b) => byText(a.toLowerCase(), b.toLowerCase()) || byText(a, b);

// The `roles` list of the config. An unreadable config, or roles that are not a list, hold none and are reported to the Checks:
const readRoleEntries = (text, problems) =>
{
  try {
    const entries = JSON.parse(text)?.roles ?? [];
    if (Array.isArray(entries)) return entries;
    problems.push(`${code('roles')} in ${CONFIG_LINK} is not a list.`);
  }
  catch {
    problems.push(`${CONFIG_LINK} is not valid JSON.`);
  }
  return [];
};

// The identifiers of each roleType, and the problems the Checks must report. A missing config holds no roles.
// An entry without a string `roleType`, or with a non-string `identifier`, is skipped:
export const loadRoles = () =>
{
  const identifiers = new Map();
  const problems = [];
  const text = readOptional(CONFIG_PATH);

  (text === null ? [] : readRoleEntries(text, problems)).forEach((entry, index) =>
  {
    const { roleType, identifier } = entry ?? {};
    if (typeof roleType !== 'string' || (identifier !== undefined && typeof identifier !== 'string'))
    {
      problems.push(`${code(`roles[${index}]`)} in ${CONFIG_LINK} is skipped: it needs a string ${code('roleType')} and, if it has one, a string ${code('identifier')}.`);
      return;
    }

    const known = identifiers.get(roleType) ?? [];
    if (identifier?.trim()) known.push(identifier.trim());
    identifiers.set(roleType, known);
  });
  return {
    identifiers,
    problems,
  };
};

// A recipient with the identifiers of its roles, when it names a roleType: `copywriter (jane@example.com, Joe)`.
export const showRecipient = (recipient, identifiers) =>
{
  const known = [...new Set(identifiers.get(recipient) ?? [])].sort(byIdentifier);
  return known.length > 0 ? `${recipient} (${known.join(', ')})` : recipient;
};
