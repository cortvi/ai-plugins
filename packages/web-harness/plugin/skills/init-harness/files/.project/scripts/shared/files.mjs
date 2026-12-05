import { existsSync, readFileSync } from 'node:fs';


// The text of a file with `\n` line endings and no byte order mark (PowerShell 5.1 writes one):
export const readText = (path) => readFileSync(path, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');

export const readOptional = (path) =>
{
  if (!existsSync(path)) return null;
  return readText(path);
};
