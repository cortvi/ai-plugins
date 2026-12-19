// The library's tree: its rows from the stored tree, the selection, the rename field.
import { createElement } from './dom';
import { attachTreeDrag } from './tree-drag';
import { createRow } from './tree-row';
import type { StoredEffect, TreeHandlers, TreeNode } from './types';


const EMPTY_HINT = 'No presets yet: Save keeps the current values.';

/**
 * Makes the tree. Nothing shows until `render` runs.
 * @param state The effect's stored state; the tree reads its `tree`, `selected` and the folders' `isExpanded`.
 * @param getHandlers Gives what the rows and the drops call; it is asked when they do, so it can be made after the tree.
 * @returns The element to put on the page, and the ways to redraw it.
 */
export const createTreeView = (state: StoredEffect, getHandlers: () => TreeHandlers) =>
{
  const element = createElement('div', 'test-effect-tree');
  const list = createElement('div', 'test-effect-list');
  // The empty area under the rows is where a drop goes to the end of the top level:
  const tail = createElement('div', 'test-effect-tail');
  element.append(list, tail);
  // A click on the empty area clears the selection:
  tail.addEventListener('click', () => getHandlers().deselect());
  let renamingId: string | null = null;

  const addRows = (rows: HTMLElement[], nodes: TreeNode[], depth: number, handlers: TreeHandlers) =>
  {
    nodes.forEach((node) =>
    {
      rows.push(createRow(node, {
        depth,
        isSelected: node.id === state.selected,
        isRenaming: node.id === renamingId,
        handlers,
        onStartRename: () => startRename(node.id),
        onEndRename: (name) =>
        {
          renamingId = null;
          if (name === undefined) render();
          else handlers.rename(node.id, name);
        },
      }));
      if (node.kind === 'folder' && node.isExpanded) addRows(rows, node.children, depth + 1, handlers);
    });
  };

  /** Redraws every row from the stored tree. */
  const render = () =>
  {
    const rows: HTMLElement[] = [];
    addRows(rows, state.tree, 0, getHandlers());
    list.replaceChildren(...(rows.length ? rows : [createElement('div', 'test-effect-hint', EMPTY_HINT)]));

    const input = list.querySelector('input');
    input?.focus();
    input?.select();
  };

  /** Opens the rename field on a node's row. */
  const startRename = (id: string) =>
  {
    renamingId = id;
    render();
  };

  /** Moves the highlight to the selected node without redrawing, so a double click still lands on its row. */
  const updateSelection = () =>
  {
    list.querySelectorAll<HTMLElement>('.test-effect-row').forEach((row) =>
    {
      row.classList.toggle('is-selected', row.dataset.id === state.selected);
    });
  };

  attachTreeDrag(element, tail, state, getHandlers);

  return { element, render, startRename, updateSelection };
};

export type TreeView = ReturnType<typeof createTreeView>;
