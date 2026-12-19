// One row of the library's tree: a preset or a folder, with its actions.
import { createButton, createElement } from './dom';
import { createIcon, type IconName } from './icons';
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

const createRowButton = (className: string, icon: IconName, title: string, onClick: () => void) =>
{
  // A button's click is not the row's: it must not select or load it.
  const button = createButton(className, '', title, (event) =>
  {
    event.stopPropagation();
    onClick();
  });
  button.ariaLabel = title;
  button.append(createIcon(icon));

  return button;
};

const createActions = (node: TreeNode, handlers: TreeHandlers) =>
{
  const actions = createElement('span', 'test-effect-actions');
  if (node.kind === 'preset')
  {
    actions.append(createRowButton('test-effect-action', 'overwrite', 'Overwrite with the current values', () => handlers.overwrite(node.id)));
  }
  actions.append(
    createRowButton('test-effect-action', 'export', 'Export as a file', () => handlers.exportNode(node.id)),
    createRowButton('test-effect-action', 'remove', 'Delete', () => handlers.remove(node.id)),
  );

  return actions;
};

/**
 * Makes the row of a node.
 * @param node The preset or folder.
 * @param options Its depth, state and what its parts call.
 * @returns The row. The tree's pointer drag picks it up, unless it is being renamed.
 */
export const createRow = (node: TreeNode, options: RowOptions): HTMLElement =>
{
  const { handlers } = options;
  const row = createElement('div', 'test-effect-row');
  row.dataset.id = node.id;
  row.style.setProperty('--depth', String(options.depth));
  row.classList.toggle('is-folder', node.kind === 'folder');
  row.classList.toggle('is-selected', options.isSelected);
  row.addEventListener('click', () => handlers.select(node.id));

  if (node.kind === 'folder')
  {
    const title = node.isExpanded ? 'Collapse' : 'Expand';
    const chevron = createRowButton('test-effect-chevron', 'chevron', title, () => handlers.toggle(node.id));
    chevron.classList.toggle('is-expanded', node.isExpanded);
    row.append(chevron);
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
