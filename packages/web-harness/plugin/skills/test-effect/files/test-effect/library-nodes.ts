// Makes the library's nodes: new ones, and ones from a file.
import { addNode } from './library';
import type { FolderNode, PresetNode, TransferNode, TreeNode, Values } from './types';


// Not `crypto.randomUUID`: it needs a secure context, and panels get tested over http on a LAN IP.
const createId = () => Math.random().toString(36).slice(2, 10);

/**
 * Makes a preset.
 * @param name The preset's name.
 * @param values The values to keep; they are copied.
 * @returns The preset, with a new id.
 */
export const createPresetNode = (name: string, values: Values): PresetNode =>
  ({ kind: 'preset', id: createId(), name, values: { ...values } });

/**
 * Makes an empty folder.
 * @param name The folder's name.
 * @returns The folder, closed, with a new id.
 */
export const createFolderNode = (name: string): FolderNode =>
  ({ kind: 'folder', id: createId(), name, children: [], isExpanded: false });

/**
 * Makes a node, with everything in it, from what a file holds. Ids are new, and names that
 * clash inside a folder get a number.
 * @param source The file's preset or folder.
 * @returns The node.
 */
export const createNodeFromTransfer = (source: TransferNode): TreeNode =>
{
  if (source.kind === 'preset') return createPresetNode(source.name, source.values);

  const folder = createFolderNode(source.name);
  source.children.forEach((child) => addNode(folder.children, createNodeFromTransfer(child)));

  return folder;
};
