// TEMPORARY (test-effect: runtime): the bindings of the params, and the reset and copy buttons.
import type { BindingParams, FolderApi } from 'tweakpane';
import { copyText } from './file-io';
import { toCode } from './transfer';
import { getDefaults, isNumberParam } from './values';
import type { EffectParam, PanelContext } from './types';


const getBindingParams = (key: string, param: EffectParam): BindingParams =>
{
  const label = param.label ?? key;
  if ('options' in param) return { label, options: param.options.map((option) => ({ text: option, value: option })) };
  if ('color' in param) return { label, view: 'color' };
  if (isNumberParam(param)) return { label, min: param.min, max: param.max, step: param.step };

  return { label };
};

/**
 * Adds a binding for each param, then the buttons that reset to the code's values and copy the current ones.
 * @param pane The pane or folder to add them to.
 * @param context The panel's context.
 */
export const addValuesUi = (pane: FolderApi, context: PanelContext) =>
{
  Object.entries(context.params).forEach(([key, param]) =>
  {
    pane.addBinding(context.values, key, getBindingParams(key, param)).on('change', context.commit);
  });

  pane.addButton({ title: 'Reset to code' }).on('click', () => context.applyValues(getDefaults(context.params)));
  pane.addButton({ title: 'Copy as code' }).on('click', () => copyText(toCode(context.values)));
};
