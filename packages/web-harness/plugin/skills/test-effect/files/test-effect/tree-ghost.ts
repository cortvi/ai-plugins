// The copy of a row that follows the pointer while it is dragged.

/**
 * Puts a copy of a row in a host, to follow the pointer.
 * @param row The dragged row.
 * @param pointer Where the pointer is, so the copy keeps its place under it.
 * @param host The element to put it in, one inside the library, which holds the theme variables its styles use.
 * @returns How to move the copy to the pointer, and how to remove it.
 */
export const createGhost = (row: HTMLElement, pointer: { x: number, y: number }, host: HTMLElement) =>
{
  const { left, top, width } = row.getBoundingClientRect();
  const offset = { x: pointer.x - left, y: pointer.y - top };
  const ghost = row.cloneNode(true) as HTMLElement;
  ghost.classList.remove('is-dragging');
  ghost.classList.add('test-effect-ghost');
  ghost.style.width = `${width}px`;
  host.append(ghost);

  const move = (x: number, y: number) =>
  {
    ghost.style.left = `${x - offset.x}px`;
    ghost.style.top = `${y - offset.y}px`;
  };
  move(pointer.x, pointer.y);

  return { move, remove: () => ghost.remove() };
};
