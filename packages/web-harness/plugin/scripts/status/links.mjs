// Links to the records and the files they name.

import { existsSync } from 'node:fs';
import { BRIEF_PATH, CONFIG_PATH, PROBLEM_MARKER, PROJECT_DIR, REMODEL_PATH } from '../shared/constants.mjs';
import { code, escapeMarkdown, link } from '../shared/markdown.mjs';
import { FILE_MARKER, REFERENCE_MARKER } from './constants.mjs';


// The path of a file of the project, from status.md (which sits in `.project/`):
const fromProject = (path) => (path.startsWith(`${PROJECT_DIR}/`) ? path.slice(PROJECT_DIR.length + 1) : `../${path}`);

export const CONFIG_LINK = link(code(CONFIG_PATH), fromProject(CONFIG_PATH));
export const BRIEF_LINK = link('brief.md', fromProject(BRIEF_PATH));
export const REMODEL_LINK = link('harness-remodel.md', fromProject(REMODEL_PATH));
export const PACKAGE_LINK = link(code('package.json'), fromProject('package.json'));

// The kind and the link target of each record id, to resolve a `ref`; `folders` maps a kind to its entries.
// The first folder wins when an id repeats:
export const mapRecords = (folders) => new Map(Object.entries(folders)
  .flatMap(([kind, entries]) => entries.map(({ data, path }) => [data.id, {
    kind,
    target: fromProject(path),
  }]))
  .reverse());

export const linkRecord = ({ data, path }) => link(escapeMarkdown(data.id), fromProject(path));

// A `ref` is a record id or a path, and the line says which; one that is neither is shown as code:
export const showReference = (reference, records) =>
{
  const record = records.get(reference);
  if (record) return `${REFERENCE_MARKER} About ${record.kind} ${link(escapeMarkdown(reference), record.target)}`;
  if (existsSync(reference)) return `${REFERENCE_MARKER} About file ${link(escapeMarkdown(reference), fromProject(reference))}`;

  return `${REFERENCE_MARKER} About ${code(reference)}`;
};

export const showFile = (path) =>
{
  if (!existsSync(path)) return `${PROBLEM_MARKER} ${code(path)}`;

  const name = path.replace(/\/+$/, '').split('/').at(-1);
  return `${FILE_MARKER} ${link(escapeMarkdown(name), fromProject(path))}`;
};
