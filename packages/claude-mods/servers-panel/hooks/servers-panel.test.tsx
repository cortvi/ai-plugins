import type { On, RenderSurface } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

const PANE = {
  plugin: 'servers-panel',
  component: 'Pane',
  requestId: 'servers',
  props: {
    title: 'Servers',
    isFocused: false,
    bodyColumns: 80,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const BAND = {
  plugin: 'servers-panel',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const row = (pid: number, port: number, extra: object) => ({
  pid,
  startedAt: `stamp-${pid}`,
  name: 'node.exe',
  ports: [port],
  isClaude: false,
  session: null,
  isProtected: false,
  ...extra,
})

const SCAN = JSON.stringify([
  row(300, 5173, {
    isClaude: true,
    session: { name: 'shop', cwd: 'V:/works/shop' },
  }),
  row(200, 3000, { isClaude: true }),
  row(400, 8080, {}),
  row(500, 4000, { isClaude: true, isProtected: true }),
])

type Pane = { id: string; title: string; isShown: boolean; isFocused: boolean; isPlaced: boolean }

// Whether a process.run argv runs this script
const runs = (name: string) => (argv: readonly string[]) => argv.some(arg => arg.endsWith(`${name}.ps1`))

// The engine beneath the plugin: a scan prints the rows, a kill prints a result
// isPlaced false is a narrow terminal's pane, surfaces empty a -p run
const engine = (on: On, { isPlaced = true, surfaces = ['desktop'] as RenderSurface[] } = {}) => {
  const argvs: string[][] = []
  const opens: object[] = []
  const panes: Pane[] = []
  const clock = mock.clock(on, { now: 1_000_000 })
  on('command.register', () => ({ value: { command: 'servers-panel' } }))
  on('ui.open', (_, e) => {
    opens.push(e)
    if (!panes.some(pane => pane.id === e.id)) {
      panes.push({ id: e.id, title: e.title ?? '', isShown: true, isFocused: false, isPlaced })
    }

    return { value: isPlaced ? { isPlaced } : { isPlaced, reason: 'narrow' } }
  })
  on('session.surfaces', () => ({ value: surfaces }))
  on('ui.focus', { plugin: '*' }, () => ({}))
  on('ui.close', (_, e) => {
    panes.splice(0, panes.length, ...panes.filter(pane => pane.id !== e.id))

    return { value: undefined }
  })
  on('ui.panes', () => ({ value: panes }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('process.hookEnv', () => ({
    value: { CLAUDE_PLUGIN_ROOT: 'C:/mod', CLAUDE_PLUGIN_DATA: 'C:/data', CLAUDE_PID: '100' },
  }))
  on('process.run', (_, e) => {
    argvs.push([...e.argv])
    const stdout = runs('scan')(e.argv) ? SCAN : '{"isKilled":true,"reason":"ok"}'

    return { value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })

  const scans = () => argvs.filter(runs('scan')).length

  return { argvs, opens, panes, clock, scans }
}

const start = ($: Engine) => $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

const mountPane = ($: Engine) => $.ui.mount({ ...PANE, surface: 'desktop' })

// The person types /servers-panel
const slash = ($: Engine) =>
  $.command.run({
    command: 'servers-panel',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  })

// A session whose person opened the pane: its scan feeds the list
const startOpen = async ($: Engine) => {
  await start($)
  await slash($)
}

// What an earlier session left in the state, by key: a write lands in it too
const seed = (on: On, stored: Record<string, unknown>) => {
  on('state.get', { plugin: 'servers-panel' }, (_, e) => ({
    value: { value: stored[e.key], version: 1 },
  }))
  on('state.set', { plugin: 'servers-panel' }, (_, e) => {
    stored[e.key] = e.value

    return { value: { isSet: true, version: 1 } }
  })
}

const listeners = (rows: object[]) => ({ shape: 'listeners-2', value: rows })

test('the list shows every row, a Kill on all but the protected one', async ($, on) => {
  engine(on)
  await startOpen($)

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })

    for (const pid of [200, 300, 400, 500]) {
      expect(await ui.find({ key: `row-${pid}` })).toBeDefined()
    }
    expect(await ui.find({ key: 'kill-400' })).toBeDefined()
    expect(await ui.find({ key: 'kill-500' })).toBeUndefined()
    expect(await ui.find({ type: 'Text', text: /shop/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Claude app/ })).toBeDefined()
    await ui.unmount()
  }
})

test('the middle column names the session, else Claude app, else the process', async ($, on) => {
  engine(on)
  await startOpen($)
  const ui = await mountPane($)
  await ui.find({ key: 'row-300' })

  expect(await ui.find({ type: 'Text', text: 'Started by' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'shop' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'Claude app' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'node' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /node\.exe/ })).toBeUndefined()
  await ui.unmount()
})

test('the first press arms the kill, the second one runs it', async ($, on) => {
  const { argvs } = engine(on)
  await startOpen($)
  const ui = await mountPane($)

  await ui.press({ key: 'kill-300' })

  expect(argvs.some(runs('kill'))).toBe(false)
  expect((await ui.find({ key: 'kill-300' }))?.text).toBe('KO')

  await ui.press({ key: 'kill-300' })

  const kill = argvs.find(runs('kill'))
  expect(kill?.slice(-4)).toEqual(['-Id', '300', '-StartedAt', 'stamp-300'])
  await ui.unmount()
})

// The scan the pane's mount starts: its argv
const mountedScan = async ($: Engine, argvs: string[][]) => {
  await startOpen($)
  const ui = await mountPane($)
  await ui.find({ key: 'row-300' })
  await ui.unmount()

  return argvs.find(runs('scan'))
}

test('the scan names the protected pid, the cache file and the default port patterns', async ($, on) => {
  const { argvs } = engine(on)

  expect((await mountedScan($, argvs))?.slice(-6)).toEqual([
    '-ProtectPid',
    '100',
    '-CachePath',
    'C:/data/web-cache.json',
    '-Ports',
    '80*,30*,33*',
  ])
})

const portsCases = [
  ['the ports option reaches the scan, comma-joined', ['8080', '5*'], '8080,5*'],
  ['a single ports pattern, stored bare, reaches the scan', '8080', '8080'],
] as const

for (const [name, ports, expected] of portsCases) {
  test(name, { options: { ports } }, async ($, on) => {
    const { argvs } = engine(on)

    expect((await mountedScan($, argvs))?.slice(-2)).toEqual(['-Ports', expected])
  })
}

test('a process on several ports links each of them', async ($, on) => {
  seed(on, { listeners: listeners([row(600, 3000, { ports: [3000, 3001] })]) })
  const ui = await mountPane($)

  expect(await ui.findAll({ type: 'Link' })).toHaveLength(2)
  await ui.unmount()
})

test('the pane opens titled Servers, with no placement', async ($, on) => {
  const { opens } = engine(on)
  await startOpen($)

  expect(opens).toHaveLength(1)
  expect(opens[0]).toMatchObject({ id: 'servers', title: 'Servers' })
  expect(opens[0]).not.toHaveProperty('placement')
})

test('a session start opens no pane', async ($, on) => {
  const { opens, panes, clock } = engine(on)
  await start($)
  await clock.advance(30_000)

  expect(opens).toHaveLength(0)
  expect(panes).toHaveLength(0)
})

test('pressing another button takes the confirmation back', async ($, on) => {
  engine(on)
  await startOpen($)
  const ui = await mountPane($)

  await ui.press({ key: 'kill-300' })

  expect((await ui.find({ key: 'kill-300' }))?.text).toBe('KO')

  await ui.press({ key: 'refresh' })

  expect((await ui.find({ key: 'kill-300' }))?.text).toBe('Kill')
  await ui.unmount()
})

test('moving the focus off the confirmation takes it back', async ($, on) => {
  engine(on)
  await startOpen($)
  const ui = await mountPane($)
  const focus = (element?: string) =>
    $.ui.focus({
      component: 'Pane',
      requestId: 'servers',
      plugin: 'servers-panel',
      element,
      origin: { kind: 'person' },
    })

  await ui.press({ key: 'kill-300' })
  await focus('kill-300')

  expect((await ui.find({ key: 'kill-300' }))?.text).toBe('KO')

  await focus('refresh')

  expect((await ui.find({ key: 'kill-300' }))?.text).toBe('Kill')
  await ui.unmount()
})

test('a value an earlier shape stored is declined', async ($, on) => {
  on('state.get', { plugin: 'servers-panel', key: 'listeners' }, () => ({
    value: { value: [{ pid: 1 }], version: 1 },
  }))

  const ui = await mountPane($)

  expect((await ui.find({ type: 'Text', text: /No web servers/ }))?.text).toBe(
    'No web servers.',
  )
  await ui.unmount()
})

test('a fresh session with servers draws the band, Open opens the pane and the band goes', async ($, on) => {
  const { opens, panes } = engine(on)
  const rows = [row(300, 5173, {}), row(400, 8080, {}), row(500, 4000, { isProtected: true })]
  seed(on, { listeners: listeners(rows) })
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  expect((await ui.find({ type: 'Text', text: /web servers running/ }))?.text).toBe('2 web servers running')
  expect(opens).toHaveLength(0)

  await ui.press({ key: 'open' })

  expect(opens).toHaveLength(1)
  expect(panes).toHaveLength(1)
  await ui.redraw()
  expect(await ui.find({ key: 'open' })).toBeUndefined()
  await ui.unmount()
})

test('the band draws nothing for a drawn pane, no servers, only protected ones or a survey', async ($, on) => {
  engine(on)
  const stored: Record<string, unknown> = {}
  seed(on, stored)
  const cases = [
    [true, [row(300, 5173, {})], false],
    [false, [], false],
    [false, [row(500, 4000, { isProtected: true })], false],
    [false, [row(300, 5173, {})], true],
  ] as const

  for (const [isDrawn, rows, hasSurvey] of cases) {
    stored.isDrawn = isDrawn
    stored.listeners = listeners([...rows])
    const ui = await $.ui.mount({
      ...BAND,
      surface: 'desktop',
      props: { ...BAND.props, hasSurvey },
    })

    expect(await ui.find({ key: 'open' })).toBeUndefined()
    await ui.unmount()
  }
})

test('/servers-panel opens an undrawn pane and closes a drawn one, isDrawn following openPane and the ui.close hook', async ($, on) => {
  const { panes } = engine(on)
  const stored: Record<string, unknown> = {}
  seed(on, stored)
  await start($)

  expect(panes).toHaveLength(0)
  expect((await slash($)).text).toBe('Servers pane opened.')
  expect(panes).toHaveLength(1)
  expect(stored.isDrawn).toBe(true)

  expect((await slash($)).text).toBe('Servers pane closed.')
  expect(panes).toHaveLength(0)
  expect(stored.isDrawn).toBe(false)
})

test('an unplaced or absent pane scans at most once per 10 s, a shown one on every tick, a hidden placed one never', async ($, on) => {
  const { panes, clock, scans } = engine(on)
  await startOpen($)
  await clock.settle()
  const [pane] = panes
  if (!pane) throw new Error('the pane is not open')
  const countScans = async () => {
    const before = scans()
    await clock.advance(15_000)

    return scans() - before
  }

  // The ticks at 3, 6, 9, 12 and 15 s: the first scans, the throttle holds until the 15th
  panes.splice(0)
  expect(await countScans()).toBe(2)

  // The ticks at 18 to 30 s: the 27th is the first 10 s after the 15th
  pane.isPlaced = false
  panes.push(pane)
  expect(await countScans()).toBe(1)

  pane.isPlaced = true
  expect(await countScans()).toBe(5)

  pane.isShown = false
  expect(await countScans()).toBe(0)
})

test('a pane that waits undrawn counts as not drawn: the band shows the count and /servers-panel opens it', async ($, on) => {
  const { panes, clock } = engine(on, { isPlaced: false })
  const stored: Record<string, unknown> = { listeners: listeners([row(300, 5173, {}), row(400, 8080, {})]) }
  seed(on, stored)
  await startOpen($)
  await clock.settle()

  expect(panes).toHaveLength(1)
  expect(stored.isDrawn).toBeFalsy()

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  expect((await ui.find({ type: 'Text', text: /web servers running/ }))?.text).toBe('2 web servers running')
  await ui.unmount()

  expect((await slash($)).text).toBe('Servers pane opened.')
  expect(panes).toHaveLength(1)
})

test('with no surface attached the ticks do not scan', async ($, on) => {
  const { clock, scans } = engine(on, { surfaces: [] })
  await start($)
  await clock.settle()
  const before = scans()

  await clock.advance(30_000)

  expect(scans()).toBe(before)
})
