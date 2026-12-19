// The text field that renames a node in place.
import { createElement } from './dom';


/**
 * Makes the rename field. Enter or leaving the field keeps the name; Escape drops it.
 * @param name The node's current name.
 * @param onEnd Called once, with the typed name, or nothing when it was cancelled.
 * @returns The field; the caller focuses it once it is on the page.
 */
export const createRenameInput = (name: string, onEnd: (name?: string) => void): HTMLInputElement =>
{
  const input = createElement('input', 'test-effect-rename');
  input.type = 'text';
  input.value = name;
  input.ariaLabel = 'Name';

  // Removing the field fires its blur, so the end has to count once:
  let isDone = false;
  const end = (value?: string) =>
  {
    if (isDone) return;

    isDone = true;
    onEnd(value);
  };

  input.addEventListener('keydown', (event) =>
  {
    if (event.key === 'Enter') end(input.value);
    else if (event.key === 'Escape') end();
  });
  input.addEventListener('blur', () => end(input.value));
  // Clicks in the field are not the row's: they must not select it.
  input.addEventListener('click', (event) => event.stopPropagation());

  return input;
};
