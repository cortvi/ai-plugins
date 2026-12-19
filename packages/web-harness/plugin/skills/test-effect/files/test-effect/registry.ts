// TEMPORARY (test-effect: runtime): what the panels of one page share, even across copies of the runtime.
import { isRecord } from './guards';


const REGISTRY_KEY = Symbol.for('test-effect.registry');
const REGISTRY_VERSION = 1;

type PanelEntry = {
  dispose: () => void
  setHiddenAll: (isHidden: boolean) => void
};

// Minimal on purpose: another copy of the runtime, maybe an older one, reads the same object.
type Registry = {
  version: typeof REGISTRY_VERSION
  panels: Map<string, PanelEntry>
  isHiddenAll: boolean
};

const isRegistry = (value: unknown): value is Registry =>
  isRecord(value) && value.version === REGISTRY_VERSION && value.panels instanceof Map;

const toggleHiddenAll = (registry: Registry) =>
{
  registry.isHiddenAll = !registry.isHiddenAll;
  registry.panels.forEach((entry) => entry.setHiddenAll(registry.isHiddenAll));
};

const createRegistry = (): Registry =>
{
  const registry: Registry = { version: REGISTRY_VERSION, panels: new Map(), isHiddenAll: false };
  // Lives as long as the page: only the first copy of the runtime adds it.
  window.addEventListener('keydown', (event) =>
  {
    if (event.altKey && event.shiftKey && event.code === 'KeyH') toggleHiddenAll(registry);
  });

  return registry;
};

// Used only when the page's registry is of another version, so this copy still works alone:
let ownRegistry: Registry | undefined;

const getRegistry = (): Registry =>
{
  const shared: unknown = Reflect.get(globalThis, REGISTRY_KEY);
  if (isRegistry(shared)) return shared;

  if (shared !== undefined)
  {
    console.warn('test-effect: the page has another registry version, so these panels are not shared with it.');
    ownRegistry ??= createRegistry();

    return ownRegistry;
  }

  const registry = createRegistry();
  Reflect.set(globalThis, REGISTRY_KEY, registry);

  return registry;
};

/**
 * Disposes the panel that has the same key, so a reload of an effect replaces it.
 * @param key The panel's `project:id`.
 * @returns The number of panels left on the page: the new panel's place in the stack.
 */
export const claimPanelSlot = (key: string): number =>
{
  const registry = getRegistry();
  registry.panels.get(key)?.dispose();

  return registry.panels.size;
};

/**
 * Adds a panel to the page's registry.
 * @param key The panel's `project:id`.
 * @param entry The panel's functions the registry calls.
 * @returns Whether hide all is on, and the function that removes the entry.
 */
export const registerPanel = (key: string, entry: PanelEntry) =>
{
  const registry = getRegistry();
  registry.panels.set(key, entry);

  return {
    isHiddenAll: registry.isHiddenAll,
    // Only the entry that is still the registered one goes, so a replaced panel can't remove its successor:
    unregister: () =>
    {
      if (registry.panels.get(key) === entry) registry.panels.delete(key);
    },
  };
};
