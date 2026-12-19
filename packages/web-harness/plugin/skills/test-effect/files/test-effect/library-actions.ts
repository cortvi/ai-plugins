// What the library's tree and toolbar do to the presets and folders.
import { downloadJson } from './file-io';
import { addNode, containsNode, findNode, getPlacement, removeNode, renameNode } from './library';
import { importFiles } from './library-import';
import { moveNode } from './library-move';
import { createFolderNode, createPresetNode } from './library-nodes';
import { createTransferFile, getFileName } from './transfer';
import { sanitizeValues } from './values';
import type { TreeView } from './tree-view';
import type { PanelContext, TreeHandlers, TreeNode } from './types';


/**
 * Makes the library's actions.
 * @param context The panel's context.
 * @param view The tree they redraw.
 * @returns What the tree calls, and one function per toolbar button.
 */
export const createLibraryActions = (context: PanelContext, view: TreeView) =>
{
  const { state } = context;

  const done = () =>
  {
    context.persist();
    view.render();
  };

  // A new node lands where the selection says, and gets the name field open:
  const addNew = (node: TreeNode) =>
  {
    addNode(getPlacement(state.tree, state.selected), node);
    state.selected = node.id;
    context.persist();
    view.startRename(node.id);
  };

  const actions: TreeHandlers & { save: () => void, createFolder: () => void, importFiles: () => Promise<void> } = {
    save: () => addNew(createPresetNode('Preset', context.values)),
    createFolder: () => addNew(createFolderNode('Folder')),
    importFiles: async () =>
    {
      await importFiles(context);
      done();
    },
    select: (id) =>
    {
      const found = findNode(state.tree, id);
      if (!found) return;

      state.selected = id;
      view.updateSelection();
      // Applying a preset persists the selection with the values:
      if (found.node.kind === 'preset') context.applyValues(sanitizeValues(found.node.values, context.params));
      else context.persist();
    },
    deselect: () =>
    {
      if (state.selected === null) return;

      state.selected = null;
      context.persist();
      view.updateSelection();
    },
    toggle: (id) =>
    {
      const found = findNode(state.tree, id);
      if (found?.node.kind !== 'folder') return;

      found.node.isExpanded = !found.node.isExpanded;
      done();
    },
    rename: (id, name) =>
    {
      renameNode(state.tree, id, name);
      done();
    },
    overwrite: (id) =>
    {
      const found = findNode(state.tree, id);
      if (found?.node.kind !== 'preset') return;
      if (!window.confirm(`Overwrite the preset "${found.node.name}" with the current values?`)) return;

      found.node.values = { ...context.values };
      done();
    },
    exportNode: (id) =>
    {
      const found = findNode(state.tree, id);
      if (!found) return;

      const file = createTransferFile(context.project, context.id, found.node);
      downloadJson(getFileName(file), file);
    },
    remove: (id) =>
    {
      const found = findNode(state.tree, id);
      if (!found) return;

      const isFull = found.node.kind === 'preset' || found.node.children.length > 0;
      const what = found.node.kind === 'preset' ? 'the preset' : 'the folder, with everything in it,';
      if (isFull && !window.confirm(`Delete ${what} "${found.node.name}"?`)) return;

      removeNode(state.tree, id);
      if (state.selected !== null && containsNode(found.node, state.selected)) state.selected = null;
      done();
    },
    move: (id, targetId, position) =>
    {
      if (moveNode(state.tree, id, targetId, position)) done();
    },
  };

  return actions;
};
