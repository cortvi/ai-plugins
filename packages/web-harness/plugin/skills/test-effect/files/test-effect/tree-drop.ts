// Where a drag is over the library's tree: the row and the part of it, or the empty area under the list.
import type { DropPosition } from './types';


/** The share of a row's height, from each edge, that drops before or after it. */
const EDGE = 0.25;

export type Drop = {
  /** The row it is over, or null for the empty area under the list. */
  targetId: string | null
  position: DropPosition
  /** What shows it, and with which class. */
  element: HTMLElement
  className: string
};

/**
 * Finds the row an event is over.
 * @param target The event's target.
 * @returns The row the target is, or is inside, if any.
 */
export const getRow = (target: EventTarget | null) =>
{
  // Some browsers target the text node inside a row:
  const element = target instanceof Node && !(target instanceof Element) ? target.parentElement : target;

  return element instanceof Element ? element.closest<HTMLElement>('.test-effect-row') : null;
};

// The edges are before and after; the middle is into a folder, and the nearer half of a preset:
const getPosition = (ratio: number, isFolder: boolean): DropPosition =>
{
  if (ratio < EDGE) return 'before';
  if (ratio > 1 - EDGE) return 'after';
  if (isFolder) return 'into';

  return ratio < 0.5 ? 'before' : 'after';
};

/**
 * Works out where a dragged node would land.
 * @param event The drag event.
 * @param tail The empty area under the rows, where anything but a row drops.
 * @returns The target, the position and what to light up.
 */
export const getDrop = (event: DragEvent, tail: HTMLElement): Drop =>
{
  const row = getRow(event.target);
  const targetId = row?.dataset.id;
  if (!row || targetId === undefined) return { targetId: null, position: 'into', element: tail, className: 'is-drop-before' };

  const { top, height } = row.getBoundingClientRect();
  const position = getPosition((event.clientY - top) / height, row.classList.contains('is-folder'));

  return { targetId, position, element: row, className: `is-drop-${position}` };
};
