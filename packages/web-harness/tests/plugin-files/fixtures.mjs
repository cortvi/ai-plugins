import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PLUGIN_ROOT } from '../helpers.mjs';


export const readText = (...parts) => readFileSync(join(PLUGIN_ROOT, ...parts), 'utf8').replace(/\r\n/g, '\n');
export const readJson = (...parts) => JSON.parse(readText(...parts));
export const listFiles = (folder) => readdirSync(join(PLUGIN_ROOT, folder)).sort();

// The first column of each row of a skill file's tables, as the paths it names in backticks:
export const tableTargets = (...parts) => readText(...parts)
  .split('\n')
  .filter((line) => line.startsWith('| `'))
  .flatMap((line) => [...line.split('|')[1].matchAll(/`([^`]+)`/g)].map((match) => match[1]));

export const KICKOFF_DIR = join(PLUGIN_ROOT, 'skills', 'kickoff');

// Every `${CLAUDE_SKILL_DIR}/<path>` a file of a skill names, as the path:
export const skillLinks = (skill, name) => [...readText('skills', skill, name).matchAll(/\$\{CLAUDE_SKILL_DIR\}\/([^\s)`]+)/g)].map((match) => match[1].replace(/[.,;:]+$/, ''));

// Fails on each path of `targets` that is missing under a skill's `files/` folder:
export const assertFilesExist = (folder, targets) =>
{
  for (const target of targets) assert.ok(existsSync(join(folder, target)), `files/${target} does not exist`);
};
