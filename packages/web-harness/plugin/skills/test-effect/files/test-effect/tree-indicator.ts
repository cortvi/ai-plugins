// The line or frame that shows where a drag would drop.
import type { Drop } from './tree-drop';


/**
 * Makes the indicator of a drag. It lights one element at a time.
 * @returns How to light a drop (none turns it off), and how to turn it off.
 */
export const createDropIndicator = () =>
{
  let shown: Pick<Drop, 'element' | 'className'> | undefined;

  const clear = () =>
  {
    shown?.element.classList.remove(shown.className);
    shown = undefined;
  };

  const show = (drop: Drop | undefined) =>
  {
    if (!drop)
    {
      clear();

      return;
    }

    const { element, className } = drop;
    if (shown?.element === element && shown.className === className) return;

    clear();
    element.classList.add(className);
    shown = { element, className };
  };

  return { show, clear };
};
