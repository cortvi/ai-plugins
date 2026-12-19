// TEMPORARY (test-effect: runtime): two slots of values to flip between, for judging a change by eye.
import type { FolderApi } from 'tweakpane';
import type { PanelContext, Values } from './types';


/**
 * Adds the A/B compare folder.
 * @param pane The pane or folder to add it to.
 * @param context The panel's context.
 */
export const addCompareUi = (pane: FolderApi, context: PanelContext) =>
{
  const folder = pane.addFolder({ title: 'Compare', expanded: false });
  const slots: { a?: Values, b?: Values } = {};
  let showing: 'a' | 'b' | undefined;

  const refresh = () =>
  {
    toggle.disabled = !slots.a || !slots.b;
    toggle.title = showing ? `A/B (showing ${showing.toUpperCase()})` : 'A/B';
  };

  folder.addButton({ title: 'Set A' }).on('click', () =>
  {
    slots.a = { ...context.values };
    showing = 'a';
    refresh();
  });
  folder.addButton({ title: 'Set B' }).on('click', () =>
  {
    slots.b = { ...context.values };
    showing = 'b';
    refresh();
  });
  const toggle = folder.addButton({ title: 'A/B', disabled: true });
  toggle.on('click', () =>
  {
    const next = showing === 'a' ? 'b' : 'a';
    const values = slots[next];
    if (!values) return;

    showing = next;
    context.applyValues(values);
    refresh();
  });
};
