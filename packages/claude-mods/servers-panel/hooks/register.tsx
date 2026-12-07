import type { Register } from 'claude-code'

import { openPane, tick } from './actions'
import { drawBand } from './band'
import { disarmKill, watchDisarm } from './disarm'
import { drawPane } from './pane'
import { findPane } from './panes'
import { setPorts } from './scripts'
import { PANE, readIsClosed, setIsClosed } from './state'

const TICK_MS = 3000

export const register: Register = (on, options) => {
  setPorts(options.ports as readonly string[])

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'servers-panel',
      description: 'Show or hide the listening servers pane',
    })
    $.clock.every(TICK_MS, () => {
      void tick($)
    })
    // An arming doesn't survive a reload: its watch timer doesn't
    await disarmKill($)
    if (!(await readIsClosed($))) void openPane($)

    return next(e)
  })

  on('command.run', { command: 'servers-panel' }, async $ => {
    // An undrawn pane counts as not open: a typed command is an asked open, placed at any width
    const pane = await findPane($)
    if (pane?.isPlaced) {
      await $.ui.close({ id: PANE })

      return { text: 'Servers pane closed.' }
    }
    await openPane($)

    return { text: 'Servers pane opened.' }
  })

  on('ui.open', { id: 'servers' }, async ($, e, next) => {
    await setIsClosed($, false)

    return next(e)
  })

  on('ui.close', { id: 'servers' }, async ($, e, next) => {
    if (e.origin.kind !== 'unload') await setIsClosed($, true)

    return next(e)
  })

  watchDisarm(on)
  drawPane(on)
  drawBand(on)
}
