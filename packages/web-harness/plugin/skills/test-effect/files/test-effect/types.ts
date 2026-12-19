// The types the runtime's modules share.

export type NumberParam = { value: number, min?: number, max?: number, step?: number, label?: string };
export type BooleanParam = { value: boolean, label?: string };
/** A hex colour. */
export type ColorParam = { value: string, color: true, label?: string };
export type SelectParam = { value: string, options: string[], label?: string };
export type EffectParam = NumberParam | BooleanParam | ColorParam | SelectParam;
export type EffectParams = Record<string, EffectParam>;
export type EffectValues<P extends EffectParams> = { [K in keyof P]: P[K]['value'] };

export type ParamValue = number | boolean | string;
export type Values = Record<string, ParamValue>;

export type EffectPanelOptions<P extends EffectParams> = {
  /** Namespaces the storage: several projects share the `localhost` origins. */
  project: string
  /** The effect's id, in kebab-case: it namespaces the storage, the DOM and the markers. */
  id: string
  title: string
  /** The panel shows only while this is in view. */
  target: Element
  /** Each `value` is the code's current one: the defaults. */
  params: P
  onChange: (values: EffectValues<P>) => void
  /** Adds a Replay button. */
  onReplay?: () => void
  /** Adds a time scale slider, from 0.1 to 2. */
  onTimeScale?: (scale: number) => void
};

/** A saved set of values. */
export type PresetNode = {
  kind: 'preset'
  id: string
  name: string
  values: Values
};

/** A group of presets and folders. */
export type FolderNode = {
  kind: 'folder'
  id: string
  name: string
  children: TreeNode[]
  isExpanded: boolean
};

export type TreeNode = PresetNode | FolderNode;

/** Where a dragged node lands, relative to the node it is dropped on. */
export type DropPosition = 'before' | 'after' | 'into';

export type Position = {
  x: number
  y: number
};

/** What `localStorage` holds for one effect. */
export type StoredEffect = {
  version: 2
  /** The last values, restored on reload. */
  values: Values | null
  /** The library's top level. */
  tree: TreeNode[]
  /** The id of the selected node, if any. */
  selected: string | null
  position: Position | null
  isCollapsed: boolean
};

/** What the panel's parts share: the live values and the way to change them. */
export type PanelContext = {
  project: string
  id: string
  params: EffectParams
  state: StoredEffect
  /** The object the bindings edit. */
  values: Values
  /** Replaces the values, as a preset or a reset does: the bindings refresh and `onChange` fires once. */
  applyValues: (values: Values) => void
  /** Keeps the values after the bindings edited them, and tells `onChange`. */
  commit: () => void
  /** Writes the state to `localStorage`: once a frame at most, and when the page goes away. */
  persist: () => void
};

/** A preset or a folder in a file: ids are made on import. */
export type TransferNode =
  | { kind: 'preset', name: string, values: Values }
  | { kind: 'folder', name: string, children: TransferNode[] };

/** The file `export` writes and `import` reads. */
export type TransferFile = { testEffect: 2, project: string, effect: string } & TransferNode;

/** What the library's tree asks for; the library's actions do it. */
export type TreeHandlers = {
  select: (id: string) => void
  /** Clears the selection, so the next new node goes to the top level. */
  deselect: () => void
  toggle: (id: string) => void
  rename: (id: string, name: string) => void
  overwrite: (id: string) => void
  exportNode: (id: string) => void
  remove: (id: string) => void
  /** `targetId` is null to drop at the end of the top level. */
  move: (id: string, targetId: string | null, position: DropPosition) => void
};
