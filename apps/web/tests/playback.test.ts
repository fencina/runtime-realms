import { describe, expect, it } from 'vitest';
import {
  createPlaybackReducer,
  type Playback,
  type PlaybackAction,
} from '../src/player/playback.ts';

const ranges = [
  { from: 0, to: 0 },
  { from: 0, to: 2 },
  { from: 2, to: 5 },
];
const run = (animate: boolean, start: Playback, ...actions: PlaybackAction[]) =>
  actions.reduce(createPlaybackReducer(ranges, animate), start);
const start: Playback = { step: 0, cursor: 0, playing: false };

describe('playback', () => {
  it('plays a step event by event and stops at its end', () => {
    expect(run(true, start, { type: 'next' })).toEqual({ step: 1, cursor: 0, playing: true });
    const ticks = Array.from({ length: 5 }, () => ({ type: 'tick' }) as const);
    expect(run(true, start, { type: 'next' }, ...ticks)).toEqual({
      step: 1,
      cursor: 2,
      playing: false,
    });
  });

  it('starts the next step from a consistent state when the reader skips ahead', () => {
    expect(run(true, start, { type: 'next' }, { type: 'next' })).toEqual({
      step: 2,
      cursor: 2,
      playing: true,
    });
  });

  it('goes back to the settled end of the previous step', () => {
    const end: Playback = { step: 2, cursor: 4, playing: true };
    expect(run(true, end, { type: 'previous' })).toEqual({ step: 1, cursor: 2, playing: false });
    expect(run(true, start, { type: 'previous' })).toEqual(start);
  });

  it('settles instead of overrunning the last step', () => {
    expect(run(true, { step: 2, cursor: 3, playing: true }, { type: 'next' })).toEqual({
      step: 2,
      cursor: 5,
      playing: false,
    });
  });

  it('restarts and replays a step', () => {
    const end: Playback = { step: 2, cursor: 5, playing: false };
    expect(run(true, end, { type: 'restart' })).toEqual(start);
    expect(run(true, end, { type: 'replay-step' })).toEqual({ step: 2, cursor: 2, playing: true });
  });

  it('pauses, resumes, and replays when toggled at the end', () => {
    const middle: Playback = { step: 2, cursor: 3, playing: true };
    expect(run(true, middle, { type: 'toggle' })).toEqual({ ...middle, playing: false });
    expect(run(true, middle, { type: 'toggle' }, { type: 'toggle' })).toEqual(middle);
    expect(run(true, { step: 2, cursor: 5, playing: false }, { type: 'toggle' }).cursor).toBe(2);
  });

  it('opens steps at their final state with reduced motion', () => {
    expect(run(false, start, { type: 'next' })).toEqual({ step: 1, cursor: 2, playing: false });
  });

  it('moves to the step that contains an inspected event', () => {
    expect(run(true, start, { type: 'go-to-event', sequence: 4 })).toEqual({
      step: 2,
      cursor: 4,
      playing: false,
    });
    expect(run(true, start, { type: 'go-to-event', sequence: 99 })).toEqual(start);
  });
});
