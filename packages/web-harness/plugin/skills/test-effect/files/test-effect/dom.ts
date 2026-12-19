// Makes an element with a class and a text, for the library's DOM.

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
