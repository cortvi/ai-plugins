// TEMPORARY (test-effect: runtime): the types the runtime's modules share.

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

export type Preset = {
  name: string
  values: Values
};

export type Folder = {
  name: string
  presets: Preset[]
};

export type Position = {
  x: number
  y: number
};

/** What `localStorage` holds for one effect. */
export type StoredEffect = {
  version: 1
  /** The last values, restored on reload. */
  values: Values | null
  /** The folder the library shows. */
  folder: string
  folders: Folder[]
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
  /** Writes the state to `localStorage`. */
  persist: () => void
};

/** The file `export` writes and `import` reads. */
export type TransferFile =
  | { testEffect: 1, project: string, effect: string, kind: 'preset', name: string, values: Values }
  | { testEffect: 1, project: string, effect: string, kind: 'folder', name: string, presets: Preset[] };
