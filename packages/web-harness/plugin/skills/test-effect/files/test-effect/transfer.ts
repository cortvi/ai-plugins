// The JSON files presets and folders travel in, and the code copy.
import type { TransferFile, TransferNode, TreeNode, Values } from './types';


export const FILE_VERSION = 2;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

const toSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const toLiteral = (value: Values[string]) =>
  typeof value === 'string' ? `'${value.replace(/\\/g, '\\\\').replace(/'/g, '\\\'')}'` : String(value);

// Files carry no ids: they are made on import.
const toTransferNode = (node: TreeNode): TransferNode =>
  node.kind === 'preset' ?
    { kind: 'preset', name: node.name, values: { ...node.values } } :
    { kind: 'folder', name: node.name, children: node.children.map(toTransferNode) };

/**
 * Makes the file of a preset or a folder, with everything in it.
 * @param project The project the effect belongs to.
 * @param effect The effect's id.
 * @param node The node to export.
 * @returns The file's content.
 */
export const createTransferFile = (project: string, effect: string, node: TreeNode): TransferFile => ({
  testEffect: FILE_VERSION,
  project,
  effect,
  ...toTransferNode(node),
});

/**
 * Names the file of an export.
 * @param file The file's content.
 * @returns `<effect>--<name>.preset.json` or `.folder.json`.
 */
export const getFileName = (file: TransferFile): string =>
  `${file.effect}--${toSlug(file.name) || file.kind}.${file.kind}.json`;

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
