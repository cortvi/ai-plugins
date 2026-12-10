import { atom, read, update } from 'claude-code'
import type { StateDollar } from 'claude-code'

import type { Listener } from '../types'

export const PANE = 'servers'

// The scan that lists what a module reads and writes follows `$` only into a
// function declaration, and takes an atom only from its own file: the atoms
// stay here, and the rest of the mod goes through these functions.

// Change the tag when a row's fields change: it declines what an earlier
// version stored, which outlives a reload.
const listeners = atom(
  { plugin: 'servers-panel', key: 'listeners' } as const,
  [],
  { shape: 'listeners-2' },
)
const armed = atom({ plugin: 'servers-panel', key: 'armed' } as const, null)
// Open and placed by a surface: closed, or waiting undrawn (a narrow terminal), is not drawn
const isDrawn = atom({ plugin: 'servers-panel', key: 'isDrawn' } as const, false)
const error = atom({ plugin: 'servers-panel', key: 'error' } as const, null)

export async function readView($: StateDollar) {
  return {
    rows: await read($, listeners),
    armedPid: await read($, armed),
    failure: await read($, error),
  }
}

// How many servers the band above the prompt counts: 0 while the pane is drawn
export async function readBand($: StateDollar) {
  // A drawn pane's band draws nothing: it doesn't follow the scans
  if (await read($, isDrawn)) return 0

  // Claude's own listeners never stop: counting them would keep the band up for good
  return (await read($, listeners)).filter(row => !row.isProtected).length
}

export async function readArmed($: StateDollar) {
  return read($, armed)
}

// Every scan writes these and a write redraws the pane: an unchanged value skips it
export async function setListeners($: StateDollar, rows: Listener[]) {
  if (JSON.stringify(await read($, listeners)) === JSON.stringify(rows)) return
  await update($, listeners, () => rows)
}

export async function setError($: StateDollar, message: string | null) {
  if ((await read($, error)) === message) return
  await update($, error, () => message)
}

export async function setArmed($: StateDollar, pid: number | null) {
  await update($, armed, () => pid)
}

// The tick calls this every 3 s and a write redraws the band: an unchanged value skips it
export async function setIsDrawn($: StateDollar, value: boolean) {
  if ((await read($, isDrawn)) === value) return
  await update($, isDrawn, () => value)
}
