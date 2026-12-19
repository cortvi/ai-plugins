// Reads the text of an imported file.
import { isRecord } from './guards';
import { FILE_VERSION } from './transfer';
import { sanitizeValues } from './values';
import type { EffectParams, TransferFile, TransferNode } from './types';


// A folder keeps the children that are valid and drops the rest:
const parseNode = (json: unknown, params: EffectParams): TransferNode | undefined =>
{
  if (!isRecord(json) || typeof json.name !== 'string') return undefined;
  if (json.kind === 'preset') return { kind: 'preset', name: json.name, values: sanitizeValues(json.values, params) };
  if (json.kind !== 'folder' || !Array.isArray(json.children)) return undefined;

  const children = json.children.flatMap((child) => parseNode(child, params) ?? []);

  return { kind: 'folder', name: json.name, children };
};

/**
 * Reads the text of an imported file. The values are sanitized against the params:
 * unknown keys are dropped and missing ones take the code's value.
 * @param text The file's text.
 * @param params The effect's params.
 * @returns The file, or nothing when it isn't a test-effect file of this version.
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
  const { project, effect } = json;
  const node = parseNode(json, params);
  if (typeof project !== 'string' || typeof effect !== 'string' || !node) return undefined;

  return { testEffect: FILE_VERSION, project, effect, ...node };
};
