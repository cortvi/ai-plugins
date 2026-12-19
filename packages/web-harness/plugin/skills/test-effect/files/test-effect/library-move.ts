// Moving a node in the library's tree, and when a move is allowed.
import { addNode, containsNode, findNode } from './library';
import type { NodeLocation } from './library';
import type { DropPosition, FolderNode, TreeNode } from './types';


type Move = {
  source: NodeLocation
  /** The list the node lands in, and its place there before the node leaves its own. */
  siblings: TreeNode[]
  index: number
  /** The folder a move `into` opens. */
  folder?: FolderNode
};

const planMove = (tree: TreeNode[], id: string, targetId: string | null, position: DropPosition): Move | undefined =>
{
  const source = findNode(tree, id);
  if (!source) return undefined;
  if (targetId === null) return { source, siblings: tree, index: tree.length };

  // A node can't go next to or into itself or what it holds:
  const target = findNode(tree, targetId);
  if (!target || containsNode(source.node, targetId)) return undefined;
  if (position !== 'into') return { source, siblings: target.siblings, index: target.index + (position === 'after' ? 1 : 0) };
  if (target.node.kind !== 'folder') return undefined;

  return { source, siblings: target.node.children, index: target.node.children.length, folder: target.node };
};

/**
 * Tells whether a node can be dropped where it is hovering.
 * @param tree The top level's nodes.
 * @param id The dragged node's id.
 * @param targetId The node it is over, or null for the end of the top level.
 * @param position Before, after or into the target; into takes a folder.
 * @returns Whether the move is allowed.
 */
export const canMoveNode = (tree: TreeNode[], id: string, targetId: string | null, position: DropPosition): boolean =>
  planMove(tree, id, targetId, position) !== undefined;

/**
 * Moves a node. A name that clashes where it lands gets a number, and a folder it lands in opens.
 * @param tree The top level's nodes.
 * @param id The moved node's id.
 * @param targetId The node it lands by, or null for the end of the top level.
 * @param position Before, after or into the target.
 * @returns Whether it moved.
 */
export const moveNode = (tree: TreeNode[], id: string, targetId: string | null, position: DropPosition): boolean =>
{
  const move = planMove(tree, id, targetId, position);
  if (!move) return false;

  const { source, siblings, folder } = move;
  // Taking the node out of its list shifts what comes after it:
  const index = siblings === source.siblings && source.index < move.index ? move.index - 1 : move.index;
  source.siblings.splice(source.index, 1);
  addNode(siblings, source.node, index);
  if (folder) folder.isExpanded = true;

  return true;
};
