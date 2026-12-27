import { describe, expect, it } from 'vitest';
import { createReplay, resolveSteps, selectEvent } from '../src/replay/index.ts';
import { syntheticEvent as event } from './fixtures.ts';

describe('createReplay', () => {
  const replay = createReplay(['a', 'b', 'c'], '', (state, next) => state + next);

  it('gives the same state for a cursor in any direction', () => {
    const forwards = [0, 1, 2, 3].map((cursor) => replay.stateAt(cursor));
    const backwards = [3, 2, 1, 0].map((cursor) => replay.stateAt(cursor)).reverse();
    expect(forwards).toEqual(['', 'a', 'ab', 'abc']);
    expect(backwards).toEqual(forwards);
  });

  it('rejects a cursor outside the recording', () => {
    expect(() => replay.stateAt(4)).toThrow(RangeError);
    expect(() => replay.stateAt(-1)).toThrow(RangeError);
  });
});

const events = [
  event(1, { type: 'message.sent', correlationId: 'a' }),
  event(2, { type: 'message.received', correlationId: 'a', payload: { again: false } }),
  event(3, { type: 'message.received', correlationId: 'a', payload: { again: true } }),
];

describe('selectEvent', () => {
  it.each([
    [{ type: 'message.received' }, 2],
    [{ type: 'message.received', occurrence: 2 }, 3],
    [{ type: 'message.received', occurrence: 'last' as const }, 3],
    [{ type: 'message.received', payload: { again: true } }, 3],
    [{ type: 'message.sent', message: 'a', actor: 'tester' }, 1],
  ])('%j finds event %i', (selector, sequence) => {
    expect(selectEvent(events, selector).sequence).toBe(sequence);
  });

  it('fails when nothing matches', () => {
    expect(() => selectEvent(events, { type: 'message.sent', message: 'b' })).toThrow(
      /No recorded/,
    );
  });
});

describe('resolveSteps', () => {
  it('chains ranges and allows steps without events', () => {
    const steps = [
      { id: 'intro' },
      { id: 'sent', until: { type: 'message.sent' } },
      { id: 'pause' },
      { id: 'received', until: { type: 'message.received', occurrence: 'last' as const } },
    ];
    expect(resolveSteps(events, steps)).toEqual([
      { from: 0, to: 0 },
      { from: 0, to: 1 },
      { from: 1, to: 1 },
      { from: 1, to: 3 },
    ]);
  });

  it('rejects steps that go back in time', () => {
    const steps = [
      { id: 'late', until: { type: 'message.received' } },
      { id: 'early', until: { type: 'message.sent' } },
    ];
    expect(() => resolveSteps(events, steps)).toThrow(/"early"/);
  });
});
