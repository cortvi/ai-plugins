// The library tree's row styles and its drop indicators, on the theme variables `tree-styles.ts` sets.

const ROWS = `
.test-effect-panel .test-effect-tree {
  border-radius: 2px;
  background: var(--te-container-bg);
  color: var(--te-label-fg);
  user-select: none;
}
.test-effect-panel .test-effect-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 2px;
  height: 20px;
  padding: 0 2px 0 calc(2px + var(--depth, 0) * 12px);
  cursor: pointer;
  touch-action: none;
}
.test-effect-panel .test-effect-row:hover { background: var(--te-container-bg-hover); }
.test-effect-panel .test-effect-row.is-selected {
  background: var(--te-container-bg-active);
  color: var(--te-input-fg);
}
.test-effect-panel .test-effect-chevron,
.test-effect-panel .test-effect-action {
  display: grid;
  place-items: center;
}
.test-effect-panel .test-effect-chevron {
  flex: none;
  width: 14px;
  height: 20px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}
.test-effect-panel .test-effect-chevron.is-expanded svg { transform: rotate(90deg); }
.test-effect-panel .test-effect-chevron svg,
.test-effect-panel .test-effect-action svg {
  display: block;
  width: 10px;
  height: 10px;
}
.test-effect-panel .test-effect-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.test-effect-panel .test-effect-rename {
  flex: 1;
  min-width: 0;
  height: 16px;
  padding: 0 4px;
  border: 0;
  border-radius: 2px;
  background: var(--te-input-bg);
  color: var(--te-input-fg);
  font: inherit;
  outline: 0;
  user-select: text;
}
.test-effect-panel .test-effect-rename:focus { background: var(--te-container-bg-active); }
.test-effect-panel .test-effect-actions { display: none; gap: 2px; }
.test-effect-panel .test-effect-row:hover .test-effect-actions,
.test-effect-panel .test-effect-row.is-selected .test-effect-actions { display: flex; }
.test-effect-panel .test-effect-action {
  width: 16px;
  height: 16px;
  padding: 0;
  border: 0;
  border-radius: 2px;
  background: var(--te-button-bg);
  color: var(--te-button-fg);
  cursor: pointer;
}
.test-effect-panel .test-effect-action:hover { background: var(--te-button-bg-hover); }
.test-effect-panel .test-effect-hint {
  padding: 6px;
  line-height: 1.4;
}
.test-effect-panel .test-effect-tail { min-height: 24px; }
`;

// The row being dragged, and the copy of it that follows the pointer:
const DRAG = `
.test-effect-panel .test-effect-row.is-dragging { opacity: 0.4; }
.test-effect-panel .test-effect-ghost {
  position: fixed;
  z-index: 1;
  background: var(--te-container-bg-active);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  opacity: 0.85;
  pointer-events: none;
}
`;

// A line before or after a row, a frame around a folder it goes into:
const DROP = `
.test-effect-panel .is-drop-before { box-shadow: inset 0 2px 0 var(--te-label-fg); }
.test-effect-panel .is-drop-after { box-shadow: inset 0 -2px 0 var(--te-label-fg); }
.test-effect-panel .is-drop-into {
  background: var(--te-container-bg-active);
  box-shadow: inset 0 0 0 1px var(--te-label-fg);
}
`;

/** The rows', the drag's and the drop indicators' CSS. */
export const ROW_CSS = ROWS + DRAG + DROP;
