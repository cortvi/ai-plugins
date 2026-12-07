import type { EngineInterface } from 'claude-code'

import type { Listener } from '../types'
import { armKill, disarmKill } from './disarm'
import { findPane } from './panes'
import { kill, scan } from './scripts'
import { PANE, readArmed, setIsClosed, setIsWaiting } from './state'

// A pane nobody sees only feeds the band's count: it scans this rarely
const HIDDEN_SCAN_MS = 10_000

let lastScanAt = 0

export async function openPane($: EngineInterface) {
  const { isPlaced } = await $.ui.open({ id: PANE, title: 'Servers', placement: 'widget' })
  await setIsWaiting($, !isPlaced)
  // An undrawn pane's count comes from the tick
  if (isPlaced) await scan($)
}

// A press's closure doesn't reach this plugin's own ui.open hook: the band's Open clears isClosed itself
export async function openFromClosed($: EngineInterface) {
  await setIsClosed($, false)
  await openPane($)
}

// A shown pane scans on every tick, a hidden one once HIDDEN_SCAN_MS has passed
export async function tick($: EngineInterface) {
  // Nothing draws here (a -p run): a scan would feed nobody
  if ((await $.session.surfaces()).length === 0) return
  const pane = await findPane($)
  // A widened terminal places the pane with no event to this plugin
  await setIsWaiting($, Boolean(pane && !pane.isPlaced))
  if (pane?.isShown && pane.isPlaced) {
    await scan($)

    return
  }
  const now = await $.clock.now()
  if (now - lastScanAt < HIDDEN_SCAN_MS) return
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
