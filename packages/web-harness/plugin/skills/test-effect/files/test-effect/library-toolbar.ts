// The library's toolbar: Save, New folder and Import.
import { createElement } from './dom';

type ToolbarActions = {
  save: () => void
  createFolder: () => void
  importFiles: () => void
};

const createTool = (text: string, title: string, onClick: () => void) =>
{
  const button = createElement('button', 'test-effect-tool', text);
  button.type = 'button';
  button.title = title;
  button.addEventListener('click', onClick);

  return button;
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
    createTool('Save', 'Save the current values as a preset', actions.save),
    createTool('New folder', 'Add a folder', actions.createFolder),
    createTool('Import', 'Add presets and folders from files', actions.importFiles),
  );

  return toolbar;
};
