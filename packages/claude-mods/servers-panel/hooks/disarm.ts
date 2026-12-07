import type { EngineInterface, On, Timer } from 'claude-code'

import { findPane } from './panes'
import { readArmed, setArmed } from './state'

const POLL_MS = 250

// Watches the pane's keyboard while a row is armed: it lives and dies with the arming
let watch: Timer | null = null

export function killKey(pid: number) {
  return `kill-${pid}`
}

async function isPaneFocused($: EngineInterface) {
  return (await findPane($))?.isFocused === true
}

function stopWatch() {
  watch?.cancel()
  watch = null
}

// Every way the arming ends goes through here, so the watch ends with it
export async function disarmKill($: EngineInterface) {
  stopWatch()
  await setArmed($, null)
}

async function loseKeys($: EngineInterface) {
  if (!(await isPaneFocused($))) await disarmKill($)
}

// Only a pane that held the keyboard at arming can lose it: a click on the
// desktop may not give it the keyboard at all
export async function armKill($: EngineInterface, pid: number) {
  stopWatch()
  if (await isPaneFocused($)) {
    watch = $.clock.every(POLL_MS, () => {
      void loseKeys($)
    })
  }
  await setArmed($, pid)
}

// Confirming is only for a person who stays on the row: any other focus or
// press in the pane takes the confirmation back, then goes on
async function disarmElsewhere<Result>(
  $: EngineInterface,
  element: string | undefined,
  pass: () => Promise<Result>,
) {
  const armedPid = await readArmed($)
  if (armedPid !== null && element !== killKey(armedPid)) await disarmKill($)

  return pass()
}

export const watchDisarm = (on: On) => {
  on('ui.focus', { component: 'Pane', requestId: 'servers' }, ($, e, next) =>
    disarmElsewhere($, e.element, () => next(e)))

  // Runs before the Button's own onPress: pressing another row's Kill disarms, then arms it
  on('ui.press', { component: 'Pane', requestId: 'servers' }, ($, e, next) =>
    disarmElsewhere($, e.element, () => next(e)))
}
