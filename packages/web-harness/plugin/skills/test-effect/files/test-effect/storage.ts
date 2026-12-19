// TEMPORARY (test-effect: runtime): reads and writes an effect's state in localStorage.
import { isRecord } from './guards';
import { DEFAULT_FOLDER } from './library';
import type { Folder, StoredEffect } from './types';


const STORAGE_VERSION = 1;

const getStorageKey = (project: string, id: string) => `test-effect:${project}:${id}`;

const isPosition = (value: unknown) =>
  isRecord(value) && typeof value.x === 'number' && typeof value.y === 'number';

const isFolder = (value: unknown): value is Folder =>
  isRecord(value) &&
  typeof value.name === 'string' &&
  Array.isArray(value.presets) &&
  value.presets.every((preset) =>
    isRecord(preset) && typeof preset.name === 'string' && isRecord(preset.values)
  );

const isStoredEffect = (value: unknown): value is StoredEffect =>
  isRecord(value) &&
  value.version === STORAGE_VERSION &&
  (value.values === null || isRecord(value.values)) &&
  typeof value.folder === 'string' &&
  Array.isArray(value.folders) &&
  value.folders.some((folder) => isFolder(folder) && folder.name === value.folder) &&
  value.folders.every(isFolder) &&
  (value.position === null || isPosition(value.position)) &&
  typeof value.isCollapsed === 'boolean';

const createEmptyEffect = (): StoredEffect => ({
  version: STORAGE_VERSION,
  values: null,
  folder: DEFAULT_FOLDER,
  folders: [{ name: DEFAULT_FOLDER, presets: [] }],
  position: null,
  isCollapsed: false,
});

/**
 * Reads an effect's state. A missing, corrupt or old entry gives an empty state and a
 * console warning: a temporary panel never throws on what it left behind.
 * @param project The project that namespaces the storage.
 * @param id The effect's id.
 * @returns The stored state.
 */
export const readEffect = (project: string, id: string): StoredEffect =>
{
  const key = getStorageKey(project, id);
  try
  {
    const text = localStorage.getItem(key);
    if (text === null) return createEmptyEffect();

    const parsed: unknown = JSON.parse(text);
    if (isStoredEffect(parsed)) return parsed;

    console.warn(`test-effect: the stored state of "${key}" is old or corrupt, so it starts empty.`);
  }
  catch (error)
  {
    console.warn(`test-effect: could not read "${key}", so it starts empty.`, error);
  }

  return createEmptyEffect();
};

/**
 * Writes an effect's state.
 * @param project The project that namespaces the storage.
 * @param id The effect's id.
 * @param state The state to keep.
 */
export const writeEffect = (project: string, id: string, state: StoredEffect) =>
{
  try
  {
    localStorage.setItem(getStorageKey(project, id), JSON.stringify(state));
  }
  catch (error)
  {
    console.warn('test-effect: could not write the state, so it is lost on reload.', error);
  }
};
