import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PLUGIN_ROOT } from '../helpers.mjs';


export const readText = (...parts) => readFileSync(join(PLUGIN_ROOT, ...parts), 'utf8').replace(/\r\n/g, '\n');
export const readJson = (...parts) => JSON.parse(readText(...parts));
export const listFiles = (folder) => readdirSync(join(PLUGIN_ROOT, folder)).sort();
