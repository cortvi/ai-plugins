import type { EngineInterface } from 'claude-code'

import { PANE } from './state'

export async function findPane($: EngineInterface) {
  return (await $.ui.panes()).find(pane => pane.id === PANE)
}
