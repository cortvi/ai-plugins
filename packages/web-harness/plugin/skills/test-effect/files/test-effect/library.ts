// TEMPORARY (test-effect: runtime): the presets and folders of an effect, as plain edits.
import type { Folder, StoredEffect, Values } from './types';


export const DEFAULT_FOLDER = 'Default';

/**
 * Makes a name that is not taken, adding a number when it is.
 * @param taken The names in use.
 * @param name The wanted name.
 * @returns The name, or the name and the first free number from 2.
 */
export const getUniqueName = (taken: string[], name: string): string =>
{
  let unique = name;
  for (let count = 2; taken.includes(unique); count++) unique = `${name} ${count}`;

  return unique;
};

/**
 * Gets the folder the library shows, making the default one if none is left.
 * @param state The effect's stored state.
 * @returns The current folder.
 */
export const getCurrentFolder = (state: StoredEffect): Folder =>
{
  const current = state.folders.find((folder) => folder.name === state.folder);
  if (current) return current;

  const fallback = state.folders[0] ?? { name: DEFAULT_FOLDER, presets: [] };
  if (!state.folders.includes(fallback)) state.folders.push(fallback);
  state.folder = fallback.name;

  return fallback;
};

/**
 * Saves values as a preset, replacing the one with that name.
 * @param folder The folder to save in.
 * @param name The preset's name.
 * @param values The values to keep; they are copied.
 */
export const savePreset = (folder: Folder, name: string, values: Values) =>
{
  const preset = { name, values: { ...values } };
  const index = folder.presets.findIndex((item) => item.name === name);
  if (index < 0) folder.presets.push(preset);
  else folder.presets[index] = preset;
};

/**
 * Renames a preset.
 * @param folder The preset's folder.
 * @param from The current name.
 * @param to The wanted name; a number is added when another preset has it.
 * @returns The name the preset got.
 */
export const renamePreset = (folder: Folder, from: string, to: string): string =>
{
  const preset = folder.presets.find((item) => item.name === from);
  if (!preset || from === to) return from;

  preset.name = getUniqueName(folder.presets.map((item) => item.name), to);

  return preset.name;
};

/**
 * Deletes a preset.
 * @param folder The preset's folder.
 * @param name The preset's name.
 */
export const deletePreset = (folder: Folder, name: string) =>
{
  folder.presets = folder.presets.filter((item) => item.name !== name);
};

/**
 * Adds an empty folder.
 * @param state The effect's stored state.
 * @param name The wanted name; a number is added when another folder has it.
 * @returns The new folder.
 */
export const addFolder = (state: StoredEffect, name: string): Folder =>
{
  const folder = { name: getUniqueName(state.folders.map((item) => item.name), name), presets: [] };
  state.folders.push(folder);

  return folder;
};

/**
 * Renames a folder, and keeps the current one pointing at it.
 * @param state The effect's stored state.
 * @param from The current name.
 * @param to The wanted name; a number is added when another folder has it.
 */
export const renameFolder = (state: StoredEffect, from: string, to: string) =>
{
  const folder = state.folders.find((item) => item.name === from);
  if (!folder || from === to) return;

  folder.name = getUniqueName(state.folders.map((item) => item.name), to);
  if (state.folder === from) state.folder = folder.name;
};

/**
 * Deletes a folder with its presets. The library never ends up with none.
 * @param state The effect's stored state.
 * @param name The folder's name.
 */
export const deleteFolder = (state: StoredEffect, name: string) =>
{
  state.folders = state.folders.filter((item) => item.name !== name);
  getCurrentFolder(state);
};
