// Imports preset and folder files into the library.
import { pickJsonFiles } from './file-io';
import { addNode, getPlacement } from './library';
import { createNodeFromTransfer } from './library-nodes';
import { parseTransferFile } from './transfer-parse';
import type { PanelContext } from './types';


/**
 * Asks for files and adds what they hold where Save would put a preset: a preset next to
 * the selection, a folder as a subtree. Names that clash get a number, so an import never
 * overwrites. The caller saves and redraws.
 * @param context The panel's context.
 */
export const importFiles = async (context: PanelContext) =>
{
  const { state } = context;

  for (const picked of await pickJsonFiles())
  {
    const file = parseTransferFile(picked.text, context.params);
    if (!file)
    {
      console.warn(`test-effect: "${picked.name}" is not a test-effect file.`);
      continue;
    }

    if (file.effect !== context.id && !window.confirm(`"${picked.name}" is for the effect "${file.effect}", not "${context.id}". Import it anyway?`)) continue;

    addNode(getPlacement(state.tree, state.selected), createNodeFromTransfer(file));
  }
};
