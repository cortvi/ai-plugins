// TEMPORARY (test-effect: runtime): the JSON files presets and folders travel in, and the code copy.
import { isRecord } from './guards';
import { sanitizeValues } from './values';
import type { EffectParams, Folder, Preset, TransferFile, Values } from './types';


const FILE_VERSION = 1;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

const toSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const toLiteral = (value: Values[string]) =>
  typeof value === 'string' ? `'${value.replace(/\\/g, '\\\\').replace(/'/g, '\\\'')}'` : String(value);

/**
 * Makes the file of a preset.
 * @param project The project the effect belongs to.
 * @param effect The effect's id.
 * @param preset The preset to export.
 * @returns The file's content.
 */
export const createPresetFile = (project: string, effect: string, preset: Preset): TransferFile => ({
  testEffect: FILE_VERSION,
  project,
  effect,
  kind: 'preset',
  name: preset.name,
  values: preset.values,
});

/**
 * Makes the file of a folder.
 * @param project The project the effect belongs to.
 * @param effect The effect's id.
 * @param folder The folder to export.
 * @returns The file's content.
 */
export const createFolderFile = (project: string, effect: string, folder: Folder): TransferFile => ({
  testEffect: FILE_VERSION,
  project,
  effect,
  kind: 'folder',
  name: folder.name,
  presets: folder.presets,
});

/**
 * Names the file of an export.
 * @param file The file's content.
 * @returns `<effect>--<name>.preset.json` or `.folder.json`.
 */
export const getFileName = (file: TransferFile): string =>
  `${file.effect}--${toSlug(file.name) || file.kind}.${file.kind}.json`;

/**
 * Reads the text of an imported file. The values are sanitized against the params:
 * unknown keys are dropped and missing ones take the code's value.
 * @param text The file's text.
 * @param params The effect's params.
 * @returns The file, or nothing when it isn't a test-effect file.
 */
export const parseTransferFile = (text: string, params: EffectParams): TransferFile | undefined =>
{
  let json: unknown;
  try
  {
    json = JSON.parse(text);
  }
  catch
  {
    return undefined;
  }

  if (!isRecord(json) || json.testEffect !== FILE_VERSION) return undefined;
  const { project, effect, name } = json;
  if (typeof project !== 'string' || typeof effect !== 'string' || typeof name !== 'string') return undefined;

  if (json.kind === 'preset')
  {
    return { testEffect: FILE_VERSION, project, effect, kind: 'preset', name, values: sanitizeValues(json.values, params) };
  }

  if (json.kind !== 'folder' || !Array.isArray(json.presets)) return undefined;
  const presets = json.presets.filter(isRecord).flatMap((preset) =>
    typeof preset.name === 'string' ?
      [{ name: preset.name, values: sanitizeValues(preset.values, params) }] :
      []
  );

  return { testEffect: FILE_VERSION, project, effect, kind: 'folder', name, presets };
};

/**
 * Writes values as a TypeScript object literal, to paste into the effect's constants or into chat.
 * @param values The values to write.
 * @returns The literal, one key per line.
 */
export const toCode = (values: Values): string =>
{
  const lines = Object.entries(values).map(([key, value]) =>
    `  ${IDENTIFIER.test(key) ? key : toLiteral(key)}: ${toLiteral(value)},`
  );

  return `{\n${lines.join('\n')}\n}`;
};
