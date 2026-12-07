import type { On } from 'claude-code'

import { openFromClosed } from './actions'
import { readBand } from './state'

// The row above the prompt while the pane is closed or waits undrawn: it counts the servers and opens the pane
export const drawBand = (on: On) =>
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const { isUndrawn, count } = await readBand($)
    if (!isUndrawn || count === 0 || e.props.hasSurvey) return next(e)

    const { Box, Text, Button } = $.ui.resolve(e)

    return (
      <Box gap={1}>
        <Text dimColor>
          {`${count} web ${count === 1 ? 'server' : 'servers'} running`}
        </Text>
        <Button key="open" label="Open" onPress={() => openFromClosed($)} />
      </Box>
    )
  })
