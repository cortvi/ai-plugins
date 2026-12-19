// The library's tree as plain edits: find, add, remove, rename.
import type { TreeNode } from './types';


/** Where a node sits: the list that holds it, and its place in that list. */
export type NodeLocation = {
  node: TreeNode
  siblings: TreeNode[]
  index: number
};

/**
 * Makes a name that is not taken, adding a number when it is.
 * @param taken The names in use.
 * @param name The wanted name.
 * @returns The name, or the name and the first free number from 2.
 */
export const getUniqueName = (taken: string[], name: string): string =>
{
  let unique = name;
  for (let count = 2; taken.includes(unique); count++) unique = `${name} ${count}`;

  return unique;
};

/**
 * Finds a node by id, at any depth.
 * @param tree The top level's nodes.
 * @param id The node's id.
 * @returns The node and where it sits, or nothing when there is no such node.
 */
export const findNode = (tree: TreeNode[], id: string): NodeLocation | undefined =>
{
  for (const [index, node] of tree.entries())
  {
    if (node.id === id) return { node, siblings: tree, index };

    const found = node.kind === 'folder' ? findNode(node.children, id) : undefined;
    if (found) return found;
  }

  return undefined;
};

/**
 * Tells whether a node is, or holds at any depth, the node with an id.
 * @param node The node to look in.
 * @param id The id to look for.
 * @returns Whether the id is the node's own or a descendant's.
 */
export const containsNode = (node: TreeNode, id: string): boolean =>
  node.id === id || (node.kind === 'folder' && node.children.some((child) => containsNode(child, id)));

/**
 * Gets the list a new node goes in: the selected folder, the selected preset's list, or the top level.
 * A selected folder opens, so the new node shows.
 * @param tree The top level's nodes.
 * @param selected The selected node's id.
 * @returns The list to add to.
 */
export const getPlacement = (tree: TreeNode[], selected: string | null): TreeNode[] =>
{
  const found = selected === null ? undefined : findNode(tree, selected);
  if (!found) return tree;
  if (found.node.kind === 'preset') return found.siblings;

  found.node.isExpanded = true;

  return found.node.children;
};

/**
 * Adds a node to a list. A name that clashes with a sibling gets a number.
 * @param siblings The list to add to.
 * @param node The node; its name may change.
 * @param index The place in the list; the end by default.
 */
export const addNode = (siblings: TreeNode[], node: TreeNode, index = siblings.length) =>
{
  node.name = getUniqueName(siblings.map((item) => item.name), node.name);
  siblings.splice(index, 0, node);
};

/**
 * Removes a node with everything in it.
 * @param tree The top level's nodes.
 * @param id The node's id.
 * @returns The removed node, or nothing when there is no such node.
 */
export const removeNode = (tree: TreeNode[], id: string): TreeNode | undefined =>
{
  const found = findNode(tree, id);
  if (!found) return undefined;

  found.siblings.splice(found.index, 1);

  return found.node;
};

/**
 * Renames a node. An empty name changes nothing; one a sibling has gets a number.
 * @param tree The top level's nodes.
 * @param id The node's id.
 * @param name The wanted name.
 */
export const renameNode = (tree: TreeNode[], id: string, name: string) =>
{
  const found = findNode(tree, id);
  const wanted = name.trim();
  if (!found || !wanted) return;

  const taken = found.siblings.filter((item) => item !== found.node).map((item) => item.name);
  found.node.name = getUniqueName(taken, wanted);
};
