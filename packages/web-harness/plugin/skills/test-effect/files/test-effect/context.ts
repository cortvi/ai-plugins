// The live values of a panel and the one way they change.
import { writeEffect } from './storage';
import { getDefaults, isSameValues, sanitizeValues } from './values';
import type { EffectParams, PanelContext, StoredEffect, Values } from './types';


type ContextOptions = {
  project: string
  id: string
  params: EffectParams
  state: StoredEffect
  /** Anything that can redraw the bindings from the values: the pane. */
  pane: { refresh: () => void }
  onChange: (values: Values) => void
  onModified: (isModified: boolean) => void
};

/**
 * Creates what the panel's parts share. The values start as the last ones stored, checked
 * against the params, which may have changed since.
 * @param options The effect, its stored state and what to tell when the values change.
 * @returns The context.
 */
export const createPanelContext = (options: ContextOptions): PanelContext =>
{
  const { project, id, params, state, pane } = options;
  const defaults = getDefaults(params);
  const values = sanitizeValues(state.values, params);
  // The pane's refresh fires a change for each binding it moves: those are not edits.
  let isApplying = false;

  let isPersistPending = false;

  const flush = () =>
  {
    if (!isPersistPending) return;

    isPersistPending = false;
    window.removeEventListener('pagehide', flush);
    writeEffect(project, id, state);
  };

  // A slider drag commits on every pointer move: write once a frame, and when the page goes away.
  const persist = () =>
  {
    if (isPersistPending) return;

    isPersistPending = true;
    window.addEventListener('pagehide', flush);
    requestAnimationFrame(flush);
  };

  const commit = () =>
  {
    if (isApplying) return;

    state.values = { ...values };
    persist();
    options.onModified(!isSameValues(values, defaults));
    options.onChange({ ...values });
  };

  const applyValues = (next: Values) =>
  {
    isApplying = true;
    Object.assign(values, next);
    pane.refresh();
    isApplying = false;
    commit();
  };

  return { project, id, params, state, values, applyValues, commit, persist };
};
