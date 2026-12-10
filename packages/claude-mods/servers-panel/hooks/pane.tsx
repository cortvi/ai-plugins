import type { On, RenderChildren } from 'claude-code'

import type { Listener } from '../types'
import { pressKill } from './actions'
import { killKey } from './disarm'
import { scan } from './scripts'
import { readView } from './state'

// Port holds its width, Started by takes the rest, Action fits "Kill", the wider of Kill and KO
const PORT_WIDTH = 8
const ACTION_WIDTH = 9

const byFirstPort = (a: Listener, b: Listener) =>
  (a.ports[0] ?? 0) - (b.ports[0] ?? 0)

const lastSegment = (path: string) => path.split(/[\\/]/).findLast(Boolean)

// Who started it: the session, else the Claude app, else the bare process name
const startedBy = (row: Listener) =>
  row.session?.name ||
  (row.session && lastSegment(row.session.cwd)) ||
  (row.isClaude ? 'Claude app' : row.name.replace(/\.exe$/i, ''))

export const drawPane = (on: On) =>
  on('ui.render', { component: 'Pane', requestId: 'servers' }, async ($, e) => {
    const { Box, Text, Button, Link } = $.ui.resolve(e)
    const { rows: all, armedPid, failure } = await readView($)
    const rows = all.toSorted(byFirstPort)

    // The header and the rows share these columns, centred on the row's height
    const line = (
      key: string,
      port: RenderChildren,
      by: RenderChildren,
      action: RenderChildren,
    ) => (
      <Box key={key} width="100%" gap={1} alignItems="center">
        {/* A process on several ports lists them down: the column fits one */}
        <Box width={PORT_WIDTH} flexShrink={0} flexDirection="column">{port}</Box>
        <Box flexGrow={1} flexShrink={1} minWidth={0}>{by}</Box>
        <Box width={ACTION_WIDTH} flexShrink={0} justifyContent="flex-end">{action}</Box>
      </Box>
    )

    return (
      <Box flexDirection="column" width="100%">
        <Box width="100%" justifyContent="space-between" alignItems="center">
          <Text>
            {rows.length} open
          </Text>
          <Button key="refresh" label="Refresh" onPress={() => scan($)} />
        </Box>
        <Text dimColor wrap="clip">{'─'.repeat(e.props.bodyColumns)}</Text>
        {failure && <Text color="red">{failure}</Text>}
        {rows.length === 0 && <Text dimColor>No web servers.</Text>}
        <Box flexDirection="column" rowGap="sm">
          {line(
            'header',
            <Text dimColor>Port</Text>,
            <Text dimColor>Started by</Text>,
            null,
          )}
          {rows.map(row =>
            line(
              `row-${row.pid}`,
              row.ports.map(port => (
                <Text key={port}>
                  <Link href={`http://localhost:${port}`} label={`:${port}`} />
                </Text>
              )),
              <Text wrap="truncate-end">{startedBy(row)}</Text>,
              !row.isProtected && (
                <Button
                  key={killKey(row.pid)}
                  label={armedPid === row.pid ? 'KO' : 'Kill'}
                  variant={armedPid === row.pid ? 'primary' : undefined}
                  onPress={() => pressKill($, row)}
                />
              ),
            ),
          )}
        </Box>
      </Box>
    )
  })
