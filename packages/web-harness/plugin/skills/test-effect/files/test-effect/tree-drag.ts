// Pointer drag for the library's tree: mouse, touch and pen move a row by it, and the line shows where it lands.
import { canMoveNode } from './library-move';
import { trackDrag } from './pointer-drag';
import { createGhost } from './tree-ghost';
import { createDropIndicator } from './tree-indicator';
import { getDrop, getRow } from './tree-drop';
import type { StoredEffect, TreeHandlers } from './types';


/** How far the pointer goes, in px, before a press becomes a drag: a click stays a click. */
const THRESHOLD = 4;

/**
 * Lets the rows of the tree be dragged onto each other. A drop on the top quarter of a row
 * goes before it, on the bottom quarter after it, on the middle of a folder into it, and below
 * the list to the end of the top level. A drop that isn't allowed shows nothing and does nothing.
 * A press on a row's button or rename field, or on a row being renamed, starts nothing.
 * @param tree The element that holds the rows and the tail.
 * @param tail The empty area under the rows.
 * @param state The effect's stored state.
 * @param getHandlers Gives what a drop calls.
 */
export const attachTreeDrag = (tree: HTMLElement, tail: HTMLElement, state: StoredEffect, getHandlers: () => TreeHandlers) =>
{
  const indicator = createDropIndicator();

  const getAllowedDrop = (id: string, point: PointerEvent) =>
  {
    const under = document.elementFromPoint(point.clientX, point.clientY);
    if (!under || !tree.contains(under)) return undefined;

    const drop = getDrop(under, point.clientY, tail);

    return canMoveNode(state.tree, id, drop.targetId, drop.position) ? drop : undefined;
  };

  tree.addEventListener('pointerdown', (event) =>
  {
    const row = getRow(event.target instanceof Element ? event.target : null);
    const id = row?.dataset.id;
    const isOnControl = event.target instanceof Element && event.target.closest('button, input');
    if (!row || id === undefined || isOnControl || row.querySelector('input')) return;

    let ghost: ReturnType<typeof createGhost> | undefined;

    trackDrag(event, {
      threshold: THRESHOLD,
      onStart: () =>
      {
        row.classList.add('is-dragging');
        ghost = createGhost(row, { x: event.clientX, y: event.clientY }, tree);
      },
      onMove: (move) =>
      {
        ghost?.move(move.clientX, move.clientY);
        indicator.show(getAllowedDrop(id, move));
      },
      onEnd: (up) =>
      {
        const drop = up && getAllowedDrop(id, up);
        indicator.clear();
        ghost?.remove();
        row.classList.remove('is-dragging');
        // The move redraws the rows, which removes this one:
        if (drop) getHandlers().move(id, drop.targetId, drop.position);
      },
    });
  });
};
