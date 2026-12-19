// One pointer drag gesture, shared by the panel's grip and the tree's rows.

type DragHandlers = {
  /** How far the pointer moves, in px, before the press is a drag. */
  threshold?: number
  onStart?: () => void
  onMove: (move: PointerEvent) => void
  /** The release, or nothing when the drag was cancelled. */
  onEnd: (up?: PointerEvent) => void
};

// The browser fires a click after the release of a drag; it must not reach what was pressed:
const swallowNextClick = () =>
{
  const stop = (event: Event) => event.stopPropagation();
  window.addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0);
};

/**
 * Follows a press of the primary button until its release, so a release anywhere ends it.
 * A press that never moves past the threshold stays a click and calls nothing.
 * @param press The `pointerdown` event.
 * @param handlers What a drag calls: when it starts, on each move, and when it ends.
 */
export const trackDrag = (press: PointerEvent, handlers: DragHandlers) =>
{
  if (press.button !== 0) return;

  const { threshold = 0, onStart, onMove, onEnd } = handlers;
  const target = press.target instanceof Element ? press.target : null;
  const controller = new AbortController();
  const { signal } = controller;
  let isDragging = false;

  const end = (up?: PointerEvent) =>
  {
    // The listeners go first, since the end may redraw the rows:
    controller.abort();
    if (!isDragging) return;

    if (target?.hasPointerCapture(press.pointerId)) target.releasePointerCapture(press.pointerId);
    swallowNextClick();
    onEnd(up);
  };

  window.addEventListener('pointermove', (move) =>
  {
    if (move.pointerId !== press.pointerId) return;

    if (!isDragging)
    {
      if (Math.hypot(move.clientX - press.clientX, move.clientY - press.clientY) < threshold) return;

      isDragging = true;
      target?.setPointerCapture(press.pointerId);
      onStart?.();
    }
    onMove(move);
  }, { signal });

  window.addEventListener('pointerup', (up) =>
  {
    if (up.pointerId === press.pointerId) end(up);
  }, { signal });

  window.addEventListener('pointercancel', (cancel) =>
  {
    if (cancel.pointerId === press.pointerId) end();
  }, { signal });
};
