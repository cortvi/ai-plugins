// The library's theme variables and toolbar styles: Tweakpane's own custom properties, so it matches the pane and its themes.
import { ROW_CSS } from './tree-row-styles';


/** Tweakpane sets these only when a theme asks, so each falls back to the pane's default. */
const THEME = `
.test-effect-panel .test-effect-library {
  --te-button-bg: var(--tp-button-background-color, hsl(230, 7%, 70%));
  --te-button-bg-hover: var(--tp-button-background-color-hover, #bbbcc4);
  --te-button-bg-active: var(--tp-button-background-color-active, #d6d7db);
  --te-button-fg: var(--tp-button-foreground-color, hsl(230, 7%, 17%));
  --te-container-bg: var(--tp-container-background-color, rgb(187 188 196 / 0.1));
  --te-container-bg-hover: var(--tp-container-background-color-hover, rgb(187 188 196 / 0.15));
  --te-container-bg-active: var(--tp-container-background-color-active, rgb(187 188 196 / 0.25));
  --te-input-bg: var(--tp-input-background-color, rgb(187 188 196 / 0.1));
  --te-input-fg: var(--tp-input-foreground-color, hsl(230, 7%, 75%));
  --te-label-fg: var(--tp-label-foreground-color, rgb(187 188 196 / 0.7));
  padding: 0 4px;
}
`;

const TOOLBAR = `
.test-effect-panel .test-effect-toolbar {
  display: flex;
  gap: 4px;
  margin-bottom: 4px;
}
.test-effect-panel .test-effect-tool {
  flex: 1;
  height: 20px;
  padding: 0 4px;
  border: 0;
  border-radius: 2px;
  background: var(--te-button-bg);
  color: var(--te-button-fg);
  font: inherit;
  cursor: pointer;
}
.test-effect-panel .test-effect-tool:hover { background: var(--te-button-bg-hover); }
.test-effect-panel .test-effect-tool:active { background: var(--te-button-bg-active); }
`;

/** The library tree's CSS: theme variables, toolbar, rows and drop indicators. */
export const TREE_CSS = THEME + TOOLBAR + ROW_CSS;
