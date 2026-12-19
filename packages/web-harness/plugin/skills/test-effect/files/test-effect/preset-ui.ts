// The library folder: a toolbar and a tree of presets and folders to drag, rename and organise.
import type { FolderApi } from 'tweakpane';
import { createLibraryActions } from './library-actions';
import { createToolbar } from './library-toolbar';
import { createElement } from './dom';
import { createTreeView } from './tree-view';
import type { PanelContext } from './types';


/**
 * Adds the presets and folders library.
 * @param pane The pane or folder to add it to.
 * @param context The panel's context.
 */
export const addPresetUi = (pane: FolderApi, context: PanelContext) =>
{
  const library = pane.addFolder({ title: 'Library', expanded: false });
  // Tweakpane has no tree blade, so a separator blade hosts the tree's own DOM:
  const host = library.addBlade({ view: 'separator' }).element;
  const view = createTreeView(context.state, () => actions);
  const actions = createLibraryActions(context, view);

  const content = createElement('div', 'test-effect-library');
  content.append(createToolbar(actions), view.element);
  host.replaceChildren(content);
  view.render();
};
