import type { EngineInterface } from 'claude-code'

import type { Listener } from '../types'
import { setError, setListeners } from './state'

type KillResult = { isKilled: boolean; reason: string }

// One scan takes about a second: a tick that finds one running waits for the next
let isScanning = false

// The port patterns hold for the activation: a change to the options reloads the module
let ports = ''

let hookEnv: ReturnType<EngineInterface['process']['hookEnv']> | undefined

// The hook's environment holds for the session: it is fetched once
function env($: EngineInterface) {
  hookEnv ??= $.process.hookEnv()

  return hookEnv
}

// The setting is a string field with multiple values: one pattern arrives bare, several as a list
export function setPorts(patterns: string | readonly string[]) {
  ports = [patterns].flat().join(',')
}

const message = (failure: unknown) =>
  failure instanceof Error ? failure.message : String(failure)

async function run($: EngineInterface, name: string, args: string[]) {
  const { CLAUDE_PLUGIN_ROOT } = await env($)
  const argv = [
    'powershell',
    '-NoProfile',
    '-NonInteractive',
    '-File',
    `${CLAUDE_PLUGIN_ROOT}/scripts/${name}.ps1`,
    ...args,
  ]
  const { exitCode, stdout, stderr } = await $.process.run(argv)
  if (exitCode !== 0) throw new Error(stderr.trim() || `${name} exited ${exitCode}`)

  return JSON.parse(stdout) as unknown
}

export async function scan($: EngineInterface) {
  if (isScanning) return
  isScanning = true
  try {
    const { CLAUDE_PID, CLAUDE_PLUGIN_DATA } = await env($)
    const rows = (await run($, 'scan', [
      '-ProtectPid',
      CLAUDE_PID ?? '0',
      '-CachePath',
      `${CLAUDE_PLUGIN_DATA}/web-cache.json`,
      '-Ports',
      ports,
    ])) as Listener[]
    await setListeners($, rows)
    await setError($, null)
  } catch (failure) {
    await setError($, message(failure))
  } finally {
    isScanning = false
  }
}

export async function kill($: EngineInterface, listener: Listener) {
  try {
    const args = ['-Id', String(listener.pid), '-StartedAt', listener.startedAt]

    return (await run($, 'kill', args)) as KillResult
  } catch (failure) {
    return { isKilled: false, reason: message(failure) }
  }
}
