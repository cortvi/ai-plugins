// Native drag and drop for the library's tree: where a drop lands, and the line that shows it.
import { canMoveNode } from './library-move';
import { getDrop, getRow } from './tree-drop';
import type { Drop } from './tree-drop';
import type { StoredEffect, TreeHandlers } from './types';


/**
 * Lets the rows of the tree be dragged onto each other. A drop on the top quarter of a row
 * goes before it, on the bottom quarter after it, on the middle of a folder into it, and below
 * the list to the end of the top level. A drop that isn't allowed shows nothing and does nothing.
 * @param tree The element that holds the rows and the tail.
 * @param tail The empty area under the rows.
 * @param state The effect's stored state.
 * @param getHandlers Gives what a drop calls.
 */
export const attachTreeDrag = (tree: HTMLElement, tail: HTMLElement, state: StoredEffect, getHandlers: () => TreeHandlers) =>
{
  let draggedId: string | null = null;
  let shown: Pick<Drop, 'element' | 'className'> | undefined;

  const clear = () =>
  {
    shown?.element.classList.remove(shown.className);
    shown = undefined;
  };

  const show = ({ element, className }: Drop) =>
  {
    if (shown?.element === element && shown.className === className) return;

    clear();
    element.classList.add(className);
    shown = { element, className };
  };

  const getAllowedDrop = (event: DragEvent) =>
  {
    const drop = draggedId === null ? undefined : getDrop(event, tail);

    return drop && draggedId !== null && canMoveNode(state.tree, draggedId, drop.targetId, drop.position) ? drop : undefined;
  };

  const onOver = (event: DragEvent) =>
  {
    const drop = getAllowedDrop(event);
    if (!drop)
    {
      clear();

      return;
    }

    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    show(drop);
  };

  tree.addEventListener('dragstart', (event) =>
  {
    const row = getRow(event.target);
    // A drag that starts in the rename field is a text selection, not a row:
    if (!row || event.target !== row || !event.dataTransfer) return;

    draggedId = row.dataset.id ?? null;
    event.dataTransfer.effectAllowed = 'move';
    // Firefox starts no drag without data:
    event.dataTransfer.setData('text/plain', draggedId ?? '');
  });
  tree.addEventListener('dragenter', onOver);
  tree.addEventListener('dragover', onOver);
  tree.addEventListener('dragleave', (event) =>
  {
    if (!(event.relatedTarget instanceof Node) || !tree.contains(event.relatedTarget)) clear();
  });
  tree.addEventListener('drop', (event) =>
  {
    const drop = getAllowedDrop(event);
    const id = draggedId;
    clear();
    // The move redraws the rows, which can remove the dragged one before its `dragend`:
    draggedId = null;
    if (!drop || id === null) return;

    event.preventDefault();
    getHandlers().move(id, drop.targetId, drop.position);
  });
  tree.addEventListener('dragend', () =>
  {
    clear();
    draggedId = null;
  });
};
