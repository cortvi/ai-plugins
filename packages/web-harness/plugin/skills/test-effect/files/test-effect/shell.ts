// TEMPORARY (test-effect: runtime): the floating container: a grip to drag and collapse, a body for the pane.
import { GRIP_HEIGHT, PANEL_WIDTH, injectStyles } from './styles';
import type { Position } from './types';


const EDGE_GAP = 16; // px

type ShellOptions = {
  /** `project:id`, to find the panel in the DOM. */
  key: string
  title: string
  isCollapsed: boolean
  /** Where it was left, or none for the default spot. */
  position: Position | null
  /** How many panels the page already has: the default spot moves left for each. */
  stackIndex: number
  onMove: (position: Position) => void
  onCollapse: (isCollapsed: boolean) => void
};

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), Math.max(max, 0));

const clampToViewport = ({ x, y }: Position): Position => ({
  x: clamp(x, window.innerWidth - PANEL_WIDTH),
  y: clamp(y, window.innerHeight - GRIP_HEIGHT),
});

/**
 * Creates the panel's container on the page.
 * @param options Its title, state and callbacks.
 * @returns The element the Tweakpane goes in, and the functions that change the shell.
 */
export const createShell = (options: ShellOptions) =>
{
  injectStyles();

  const panel = document.createElement('div');
  panel.className = 'test-effect-panel is-hidden';
  panel.dataset.testEffect = options.key;

  const grip = document.createElement('div');
  grip.className = 'test-effect-grip';
  const title = document.createElement('span');
  title.className = 'test-effect-title';
  title.textContent = options.title;
  const badge = document.createElement('span');
  badge.className = 'test-effect-badge';
  badge.title = 'Differs from the code';
  const toggle = document.createElement('button');
  toggle.className = 'test-effect-toggle';
  toggle.type = 'button';
  const body = document.createElement('div');
  body.className = 'test-effect-body';

  grip.append(title, badge, toggle);
  panel.append(grip, body);
  document.body.append(panel);

  const place = (position: Position) =>
  {
    const clamped = clampToViewport(position);
    panel.style.left = `${clamped.x}px`;
    panel.style.top = `${clamped.y}px`;

    return clamped;
  };

  const setCollapsed = (isCollapsed: boolean) =>
  {
    panel.classList.toggle('is-collapsed', isCollapsed);
    toggle.textContent = isCollapsed ? '+' : '−';
    toggle.ariaLabel = isCollapsed ? 'Expand the panel' : 'Collapse the panel';
  };

  // Each panel on the page takes a column, so none covers another:
  const defaultX = window.innerWidth - PANEL_WIDTH - EDGE_GAP - options.stackIndex * (PANEL_WIDTH + EDGE_GAP);
  place(options.position ?? { x: defaultX, y: EDGE_GAP });
  setCollapsed(options.isCollapsed);

  toggle.addEventListener('click', () =>
  {
    const isCollapsed = !panel.classList.contains('is-collapsed');
    setCollapsed(isCollapsed);
    options.onCollapse(isCollapsed);
  });

  grip.addEventListener('pointerdown', (event) =>
  {
    if (event.target === toggle) return;

    const start = { x: event.clientX - panel.offsetLeft, y: event.clientY - panel.offsetTop };
    let latest = { x: panel.offsetLeft, y: panel.offsetTop };
    grip.setPointerCapture(event.pointerId);
    grip.classList.add('is-dragging');

    const onMove = (move: PointerEvent) =>
    {
      latest = place({ x: move.clientX - start.x, y: move.clientY - start.y });
    };
    const onUp = () =>
    {
      grip.classList.remove('is-dragging');
      grip.removeEventListener('pointermove', onMove);
      grip.removeEventListener('pointerup', onUp);
      grip.removeEventListener('pointercancel', onUp);
      options.onMove(latest);
    };
    grip.addEventListener('pointermove', onMove);
    grip.addEventListener('pointerup', onUp);
    grip.addEventListener('pointercancel', onUp);
  });

  return {
    body,
    /** Shows or hides the whole panel. */
    setHidden: (isHidden: boolean) => panel.classList.toggle('is-hidden', isHidden),
    /** Lights the grip's dot while the values differ from the code's. */
    setModified: (isModified: boolean) => badge.classList.toggle('is-modified', isModified),
    dispose: () => panel.remove(),
  };
};
