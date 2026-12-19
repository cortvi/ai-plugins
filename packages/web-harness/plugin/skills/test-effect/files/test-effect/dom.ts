// Makes an element or a button with a class and a text, for the library's DOM.

/**
 * Makes an element.
 * @param tag The tag name.
 * @param className The element's class.
 * @param text The element's text.
 * @returns The element.
 */
export const createElement = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] =>
{
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;

  return element;
};

/**
 * Makes a button.
 * @param className The button's class.
 * @param text The button's text.
 * @param title The button's tooltip.
 * @param onClick What a click does.
 * @returns The button.
 */
export const createButton = (className: string, text: string, title: string, onClick: (event: MouseEvent) => void) =>
{
  const button = createElement('button', className, text);
  button.type = 'button';
  button.title = title;
  button.addEventListener('click', onClick);

  return button;
};
