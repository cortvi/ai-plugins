// The library's toolbar: Save, New folder and Import.
import { createButton, createElement } from './dom';

type ToolbarActions = {
  save: () => void
  createFolder: () => void
  importFiles: () => void
};

/**
 * Makes the toolbar.
 * @param actions What the buttons do.
 * @returns The toolbar's element.
 */
export const createToolbar = (actions: ToolbarActions): HTMLElement =>
{
  const toolbar = createElement('div', 'test-effect-toolbar');
  toolbar.append(
    createButton('test-effect-tool', 'Save', 'Save the current values as a preset', actions.save),
    createButton('test-effect-tool', 'New folder', 'Add a folder', actions.createFolder),
    createButton('test-effect-tool', 'Import', 'Add presets and folders from files', actions.importFiles),
  );

  return toolbar;
};
