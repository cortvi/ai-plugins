import type { EngineInterface } from 'claude-code'

import type { Listener } from '../types'
import { armKill, disarmKill } from './disarm'
import { findPane } from './panes'
import { kill, scan } from './scripts'
import { PANE, readArmed, setIsDrawn } from './state'

// A closed or undrawn pane only feeds the band's count: it scans this rarely
const HIDDEN_SCAN_MS = 10_000

let lastScanAt = 0

// Only a person opens the pane: the command or the band's button
export async function openPane($: EngineInterface) {
  const { isPlaced } = await $.ui.open({ id: PANE, title: 'Servers' })
  await setIsDrawn($, isPlaced)
  // An undrawn pane's count comes from the tick
  if (isPlaced) await scan($)
}

// A shown pane scans on every tick, a closed or undrawn one once HIDDEN_SCAN_MS has passed
export async function tick($: EngineInterface) {
  // Nothing draws here (a -p run): a scan would feed nobody
  if ((await $.session.surfaces()).length === 0) return
  const pane = await findPane($)
  // A widened terminal places the pane with no event to this plugin
  await setIsDrawn($, Boolean(pane?.isPlaced))
  // A background tab draws no band, and the pane rescans on its next shown tick
  if (pane?.isPlaced && !pane.isShown) return
  const now = await $.clock.now()
  if (!(pane?.isShown && pane.isPlaced) && now - lastScanAt < HIDDEN_SCAN_MS) return
  lastScanAt = now
  await scan($)
}

// The first press arms the row, the second one kills
export async function pressKill($: EngineInterface, listener: Listener) {
  if ((await readArmed($)) !== listener.pid) {
    await armKill($, listener.pid)

    return
  }
  await disarmKill($)
  const { isKilled, reason } = await kill($, listener)
  if (!isKilled) $.ui.toast(reason)
  await scan($)
}
