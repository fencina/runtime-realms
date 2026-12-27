import type { StepRange } from '@runtime-realms/trace/replay';

/** Where the reader is: a step, and how many recorded events have been replayed. */
export interface Playback {
  step: number;
  cursor: number;
  playing: boolean;
}

export type PlaybackAction =
  | { type: 'next' | 'previous' | 'restart' | 'replay-step' | 'toggle' | 'tick' }
  | { type: 'go-to-step'; step: number }
  | { type: 'go-to-event'; sequence: number };

/**
 * `animate: false` serves readers who prefer reduced motion: steps then open at their final state.
 */
export function createPlaybackReducer(ranges: readonly StepRange[], animate: boolean) {
  const rangeOf = (step: number) => ranges[step] ?? { from: 0, to: 0 };
  const begin = (step: number): Playback => {
    const { from, to } = rangeOf(step);
    return animate && from < to
      ? { step, cursor: from, playing: true }
      : { step, cursor: to, playing: false };
  };
  const settled = (step: number): Playback => ({ step, cursor: rangeOf(step).to, playing: false });

  return (state: Playback, action: PlaybackAction): Playback => {
    const { from, to } = rangeOf(state.step);
    switch (action.type) {
      case 'next':
        return state.step < ranges.length - 1 ? begin(state.step + 1) : settled(state.step);
      case 'previous':
        return settled(Math.max(0, state.step - 1));
      case 'restart':
        return begin(0);
      case 'replay-step':
        return begin(state.step);
      case 'go-to-step':
        return settled(Math.min(Math.max(0, action.step), ranges.length - 1));
      case 'toggle':
        if (state.playing) return { ...state, playing: false };
        return state.cursor < to ? { ...state, playing: true } : begin(state.step);
      case 'tick': {
        if (!state.playing) return state;
        const cursor = Math.min(state.cursor + 1, to);
        return { ...state, cursor, playing: cursor < to };
      }
      case 'go-to-event': {
        const { sequence } = action;
        const within = sequence > from && sequence <= to;
        const step = within
          ? state.step
          : ranges.findIndex((range) => sequence > range.from && sequence <= range.to);
        return step < 0 ? state : { step, cursor: sequence, playing: false };
      }
    }
  };
}
