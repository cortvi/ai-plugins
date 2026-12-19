// One row of the library's tree: a preset or a folder, with its actions.
import { createElement } from './dom';
import { createRenameInput } from './tree-rename';
import type { TreeHandlers, TreeNode } from './types';


type RowOptions = {
  depth: number
  isSelected: boolean
  isRenaming: boolean
  handlers: TreeHandlers
  onStartRename: () => void
  /** The typed name, or nothing when the rename was cancelled. */
  onEndRename: (name?: string) => void
};

const createButton = (className: string, text: string, title: string, onClick: () => void) =>
{
  const button = createElement('button', className, text);
  button.type = 'button';
  button.title = title;
  button.ariaLabel = title;
  // A button's click is not the row's: it must not select or load it.
  button.addEventListener('click', (event) =>
  {
    event.stopPropagation();
    onClick();
  });

  return button;
};

const createActions = (node: TreeNode, handlers: TreeHandlers) =>
{
  const actions = createElement('span', 'test-effect-actions');
  if (node.kind === 'preset')
  {
    actions.append(createButton('test-effect-action', '↻', 'Overwrite with the current values', () => handlers.overwrite(node.id)));
  }
  actions.append(
    createButton('test-effect-action', '↓', 'Export as a file', () => handlers.exportNode(node.id)),
    createButton('test-effect-action', '×', 'Delete', () => handlers.remove(node.id)),
  );

  return actions;
};

/**
 * Makes the row of a node.
 * @param node The preset or folder.
 * @param options Its depth, state and what its parts call.
 * @returns The row. It is draggable unless it is being renamed.
 */
export const createRow = (node: TreeNode, options: RowOptions): HTMLElement =>
{
  const { handlers } = options;
  const row = createElement('div', 'test-effect-row');
  row.dataset.id = node.id;
  row.style.setProperty('--depth', String(options.depth));
  row.classList.toggle('is-folder', node.kind === 'folder');
  row.classList.toggle('is-selected', options.isSelected);
  row.draggable = !options.isRenaming;
  row.addEventListener('click', () => handlers.select(node.id));

  if (node.kind === 'folder')
  {
    const title = node.isExpanded ? 'Collapse' : 'Expand';
    row.append(createButton('test-effect-chevron', node.isExpanded ? '▾' : '▸', title, () => handlers.toggle(node.id)));
  }
  else row.append(createElement('span', 'test-effect-chevron'));

  if (options.isRenaming)
  {
    row.append(createRenameInput(node.name, options.onEndRename));

    return row;
  }

  const name = createElement('span', 'test-effect-name', node.name);
  name.title = node.name;
  name.addEventListener('dblclick', options.onStartRename);
  row.append(name, createActions(node, handlers));

  return row;
};
