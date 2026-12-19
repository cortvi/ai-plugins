// The small SVG icons of the library's row buttons.

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICONS = {
  overwrite: ['M20 12a8 8 0 1 1-2.34-5.66', 'M20 3v4.5h-4.5'],
  export: ['M12 4v11', 'M7 10l5 5 5-5', 'M5 20h14'],
  remove: ['M6 6l12 12', 'M18 6L6 18'],
  chevron: ['M9 6l6 6-6 6'],
};

const SVG_ATTRIBUTES = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '2.5',
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
  'aria-hidden': 'true',
};

export type IconName = keyof typeof ICONS;

/**
 * Makes an icon: a 24 by 24 outline in the current text color, so every icon has the same size and weight.
 * @param name Which icon.
 * @returns The SVG element.
 */
export const createIcon = (name: IconName) =>
{
  const svg = document.createElementNS(SVG_NS, 'svg');
  Object.entries(SVG_ATTRIBUTES).forEach(([name, value]) => svg.setAttribute(name, value));

  ICONS[name].forEach((data) =>
  {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', data);
    svg.append(path);
  });

  return svg;
};
