// TEMPORARY (test-effect: runtime): the library folder: the folder and preset lists, the name field, the buttons.
import type { BladeApi, FolderApi, ListBladeApi } from 'tweakpane';
import { createLibraryActions } from './library-actions';
import type { Selection } from './library-actions';
import { getCurrentFolder } from './library';
import type { PanelContext } from './types';


const NO_PRESET = '(none)';

// Tweakpane's `addBlade` returns the base class, and a list blade has no other way to be told:
const isListBlade = (blade: BladeApi): blade is ListBladeApi<string> => 'options' in blade;

/**
 * Adds the presets and folders library.
 * @param pane The pane or folder to add it to.
 * @param context The panel's context.
 */
export const addPresetUi = (pane: FolderApi, context: PanelContext) =>
{
  const library = pane.addFolder({ title: 'Library', expanded: false });
  const selection: Selection = { preset: '', name: '' };
  let lists: ListBladeApi<string>[] = [];

  // A list blade's options are fixed once it is created, so each change makes new ones:
  const addList = (index: number, label: string, names: string[], value: string, onSelect: (name: string) => void) =>
  {
    const blade = library.addBlade({
      view: 'list',
      index,
      label,
      options: names.map((name) => ({ text: name, value: name })),
      value,
    });
    if (!isListBlade(blade)) throw new Error('test-effect: Tweakpane did not make a list blade.');

    blade.on('change', (event) => onSelect(event.value));

    return blade;
  };

  const render = () =>
  {
    lists.forEach((list) => list.dispose());

    const presets = getCurrentFolder(context.state).presets.map((preset) => preset.name);
    if (!presets.includes(selection.preset)) selection.preset = presets[0] ?? '';
    lists = [
      addList(0, 'Folder', context.state.folders.map((folder) => folder.name), context.state.folder, (name) =>
      {
        context.state.folder = name;
        selection.preset = '';
        context.persist();
        render();
      }),
      addList(1, 'Preset', presets.length ? presets : [NO_PRESET], selection.preset || NO_PRESET, (name) =>
      {
        selection.preset = name === NO_PRESET ? '' : name;
      }),
    ];
    library.refresh();
  };

  const actions = createLibraryActions(context, selection, render);
  library.addBinding(selection, 'name', { label: 'Name' });
  library.addButton({ title: 'Save' }).on('click', actions.savePreset);
  library.addButton({ title: 'Load' }).on('click', actions.loadPreset);
  library.addButton({ title: 'Rename' }).on('click', actions.renamePreset);
  library.addButton({ title: 'Delete' }).on('click', actions.deletePreset);
  library.addButton({ title: 'Export' }).on('click', actions.exportPreset);

  const folders = library.addFolder({ title: 'Folder actions', expanded: false });
  folders.addButton({ title: 'New' }).on('click', actions.newFolder);
  folders.addButton({ title: 'Rename' }).on('click', actions.renameFolder);
  folders.addButton({ title: 'Delete' }).on('click', actions.deleteFolder);
  folders.addButton({ title: 'Export' }).on('click', actions.exportFolder);
  library.addButton({ title: 'Import' }).on('click', actions.importFiles);

  render();
};
