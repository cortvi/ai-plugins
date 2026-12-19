// The shell's and the library tree's styles, injected once per page.
import { TREE_CSS } from './tree-styles';


const STYLE_ID = 'test-effect-styles';

export const PANEL_WIDTH = 280; // px
export const GRIP_HEIGHT = 26; // px

const CSS = `
.test-effect-panel {
  position: fixed;
  z-index: 2147483000;
  width: ${PANEL_WIDTH}px;
  border-radius: 6px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgb(0 0 0 / 0.35);
  font: 11px/1 system-ui, sans-serif;
}
.test-effect-panel.is-hidden { display: none; }
.test-effect-grip {
  display: flex;
  align-items: center;
  gap: 6px;
  height: ${GRIP_HEIGHT}px;
  padding: 0 6px 0 10px;
  background: #1c1d22;
  color: #cfd0d6;
  cursor: grab;
  user-select: none;
  touch-action: none;
}
.test-effect-grip.is-dragging { cursor: grabbing; }
.test-effect-title {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.test-effect-badge {
  display: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #f5a524;
}
.test-effect-badge.is-modified { display: block; }
.test-effect-toggle {
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.test-effect-body {
  max-height: calc(100vh - ${GRIP_HEIGHT + 40}px);
  overflow-y: auto;
}
.test-effect-panel.is-collapsed .test-effect-body { display: none; }
${TREE_CSS}`;

/** Adds the styles to the page, unless a copy of the runtime already did. */
export const injectStyles = () =>
{
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.append(style);
};
