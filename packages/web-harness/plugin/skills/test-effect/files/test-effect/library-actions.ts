// TEMPORARY (test-effect: runtime): what the library's buttons do to the presets and folders.
import { downloadJson, pickJsonFiles } from './file-io';
import {
  addFolder,
  deleteFolder,
  deletePreset,
  getCurrentFolder,
  getUniqueName,
  renameFolder,
  renamePreset,
  savePreset,
} from './library';
import { createFolderFile, createPresetFile, getFileName, parseTransferFile } from './transfer';
import { sanitizeValues } from './values';
import type { PanelContext } from './types';


/** What the library's lists and name field show. */
export type Selection = {
  /** The selected preset of the current folder; empty when there is none. */
  preset: string
  /** The text field the new names are typed in. */
  name: string
};

/**
 * Makes the library's actions.
 * @param context The panel's context.
 * @param selection The library's selection; the actions move it.
 * @param render Redraws the library's lists after the state changed.
 * @returns One function per button.
 */
export const createLibraryActions = (context: PanelContext, selection: Selection, render: () => void) =>
{
  const { state } = context;

  const done = () =>
  {
    selection.name = '';
    context.persist();
    render();
  };

  const getName = (fallback: string) => selection.name.trim() || fallback;

  const getPreset = () => getCurrentFolder(state).presets.find((preset) => preset.name === selection.preset);

  return {
    savePreset: () =>
    {
      const folder = getCurrentFolder(state);
      const names = folder.presets.map((preset) => preset.name);
      const name = getName(selection.preset || getUniqueName(names, 'Preset'));
      if (names.includes(name) && !window.confirm(`Overwrite the preset "${name}"?`)) return;

      savePreset(folder, name, context.values);
      selection.preset = name;
      done();
    },
    loadPreset: () =>
    {
      const preset = getPreset();
      if (preset) context.applyValues(sanitizeValues(preset.values, context.params));
    },
    renamePreset: () =>
    {
      if (!selection.preset || !selection.name.trim()) return;

      selection.preset = renamePreset(getCurrentFolder(state), selection.preset, selection.name.trim());
      done();
    },
    deletePreset: () =>
    {
      deletePreset(getCurrentFolder(state), selection.preset);
      selection.preset = '';
      done();
    },
    exportPreset: () =>
    {
      const preset = getPreset();
      if (!preset) return;

      const file = createPresetFile(context.project, context.id, preset);
      downloadJson(getFileName(file), file);
    },
    newFolder: () =>
    {
      state.folder = addFolder(state, getName('Folder')).name;
      selection.preset = '';
      done();
    },
    renameFolder: () =>
    {
      if (!selection.name.trim()) return;

      renameFolder(state, state.folder, selection.name.trim());
      done();
    },
    deleteFolder: () =>
    {
      if (!window.confirm(`Delete the folder "${state.folder}" and all its presets?`)) return;

      deleteFolder(state, state.folder);
      selection.preset = '';
      done();
    },
    exportFolder: () =>
    {
      const file = createFolderFile(context.project, context.id, getCurrentFolder(state));
      downloadJson(getFileName(file), file);
    },
    importFiles: async () =>
    {
      for (const picked of await pickJsonFiles())
      {
        const file = parseTransferFile(picked.text, context.params);
        if (!file)
        {
          console.warn(`test-effect: "${picked.name}" is not a test-effect file.`);
          continue;
        }

        if (file.effect !== context.id && !window.confirm(`"${picked.name}" is for the effect "${file.effect}", not "${context.id}". Import it anyway?`)) continue;

        // Names that clash get a number, so an import never overwrites:
        const target = file.kind === 'folder' ? addFolder(state, file.name) : getCurrentFolder(state);
        const presets = file.kind === 'folder' ? file.presets : [{ name: file.name, values: file.values }];
        presets.forEach((preset) =>
        {
          const name = getUniqueName(target.presets.map((item) => item.name), preset.name);
          savePreset(target, name, preset.values);
          if (file.kind === 'preset') selection.preset = name;
        });
      }
      done();
    },
  };
};
