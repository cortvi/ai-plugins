import { CONFIG_PATH } from '../shared/constants.mjs';
import { readJsonOptional } from '../shared/files.mjs';
import { hasExpansion } from '../shared/shell/expansion.mjs';


const DEFAULT_PROTECTED = ['production', 'main'];


// Dataset and environment names are compared lowercase; a leading `~` marks a Sanity alias.
const toName = (value) => value.toLowerCase().replace(/^~/, '');


/**
 * Gives what the write does when it names no target, or a protected one. A name that holds a variable, a substitution or a brace expansion names none.
 * @param {string} command The command, as the reason names it.
 * @param {unknown[]} targets The dataset or environment names it writes to.
 * @param {string[]} protectedNames The protected names, lowercase.
 * @returns {string | null} The reason.
 */
export const checkTargets = (command, targets, protectedNames) =>
{
  const names = targets.filter((target) => typeof target === 'string' && target !== '' && !hasExpansion(target)).map(toName);
  const list = protectedNames.join(', ');

  if (!names.length) return `\`${command}\` writes to the CMS without naming a dataset or environment, which counts as protected (protected: ${list}).`;

  const hit = names.find((name) => protectedNames.includes(name));
  if (hit) return `\`${command}\` writes to the protected "${hit}" (protected: ${list}).`;

  return null;
};


/**
 * Reads the protected dataset and environment names of the project.
 * @param {string} root The project root.
 * @returns {string[]} The names, lowercase; the defaults when the project has no config.
 */
export const readProtected = (root) =>
{
  const config = readJsonOptional(`${root}/${CONFIG_PATH}`);
  if (config === null) return DEFAULT_PROTECTED;

  const names = config.protectedDatasets ?? DEFAULT_PROTECTED;
  const isValid = Array.isArray(names) && names.every((name) => typeof name === 'string');
  if (!isValid) throw new Error(`${CONFIG_PATH}: protectedDatasets must be an array of strings`);

  return names.map(toName);
};
