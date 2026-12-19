// TEMPORARY (test-effect: runtime): the replay button and the time scale slider, for effects that animate.
import type { FolderApi } from 'tweakpane';


const TIME_SCALE = { min: 0.1, max: 2, step: 0.05 };

type PlaybackOptions = {
  onReplay?: () => void
  onTimeScale?: (scale: number) => void
};

/**
 * Adds the playback controls the effect asked for.
 * @param pane The pane or folder to add them to.
 * @param options The effect's replay and time scale callbacks; each one adds its control.
 */
export const addPlaybackUi = (pane: FolderApi, options: PlaybackOptions) =>
{
  const { onReplay, onTimeScale } = options;
  if (onReplay) pane.addButton({ title: 'Replay' }).on('click', onReplay);

  if (onTimeScale)
  {
    // Not stored: a slowed-down effect should not survive a reload by surprise.
    const playback = { timeScale: 1 };
    pane.addBinding(playback, 'timeScale', { label: 'Time scale', ...TIME_SCALE })
      .on('change', (event) => onTimeScale(event.value));
  }
};
