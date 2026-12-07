export type Listener = {
  pid: number
  startedAt: string
  name: string
  ports: number[]
  isClaude: boolean
  session: { name: string | null; cwd: string } | null
  isProtected: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'servers-panel': {
      listeners: Shaped<Listener[]>
      armed: number | null
      isClosed: boolean
      isWaiting: boolean
      error: string | null
    }
  }
}
