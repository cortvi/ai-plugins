// The public API: a draggable panel that tunes an effect live.
import { addCompareUi } from './compare-ui';
import { createPanelContext } from './context';
import { claimPanelSlot, registerPanel } from './registry';
import { createShell } from './shell';
import { readEffect } from './storage';
import { addPlaybackUi } from './playback-ui';
import { addPresetUi } from './preset-ui';
import { addValuesUi } from './values-ui';
import { getDefaults, isSameValues } from './values';
import { watchVisibility } from './visibility';
import type { EffectPanelOptions, EffectParams, EffectValues } from './types';


export type { EffectPanelOptions, EffectParam, EffectParams, EffectValues } from './types';

/**
 * Puts a draggable panel on an effect to change its params live, keep them as presets,
 * compare two settings and copy the result as code. Call it only behind the app's gate (a
 * build-time constant), so the bundler drops the panel (and Tweakpane, loaded here) from
 * production. A second panel with the same `project` and `id` replaces the first.
 * @param options The effect, its params and what to call when they change.
 * @returns The function that removes the panel.
 */
export const createEffectPanel = async <P extends EffectParams>(options: EffectPanelOptions<P>) =>
{
  const { project, id, params } = options;
  const { Pane } = await import('tweakpane');

  // Everything from here on is synchronous, so two calls for one effect can't interleave:
  const key = `${project}:${id}`;
  const stackIndex = claimPanelSlot(key);
  const state = readEffect(project, id);
  let isInView = false;
  let isHiddenAll = false;

  // The shell's callbacks run only after the context below exists:
  const shell = createShell({
    key,
    title: options.title,
    isCollapsed: state.isCollapsed,
    position: state.position,
    stackIndex,
    onMove: (position) =>
    {
      state.position = position;
      context.persist();
    },
    onCollapse: (isCollapsed) =>
    {
      state.isCollapsed = isCollapsed;
      context.persist();
    },
  });
  const updateHidden = () => shell.setHidden(!isInView || isHiddenAll);

  const pane = new Pane({ container: shell.body });
  const context = createPanelContext({
    project,
    id,
    params,
    state,
    pane,
    // The values were checked against the params, so they have the shape `P` says:
    onChange: (values) => options.onChange(values as EffectValues<P>),
    onModified: shell.setModified,
  });

  addValuesUi(pane, context);
  addPlaybackUi(pane, options);
  addCompareUi(pane, context);
  addPresetUi(pane, context);
  // Restored values reach the effect, which starts from the code's:
  if (!isSameValues(context.values, getDefaults(params))) context.commit();

  const stopWatching = watchVisibility(options.target, (isVisible) =>
  {
    isInView = isVisible;
    updateHidden();
  });
  const registration = registerPanel(key, {
    dispose: () => dispose(),
    setHiddenAll: (isHidden) =>
    {
      isHiddenAll = isHidden;
      updateHidden();
    },
  });
  isHiddenAll = registration.isHiddenAll;

  let isDisposed = false;
  const dispose = () =>
  {
    if (isDisposed) return;

    isDisposed = true;
    stopWatching();
    registration.unregister();
    pane.dispose();
    shell.dispose();
  };

  return { dispose };
};
