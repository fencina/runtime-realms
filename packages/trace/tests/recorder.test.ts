import { describe, expect, it } from 'vitest';
import { TraceRecorder, preciseNow, type EmittedEvent } from '../src/recorder/index.ts';

const emitted = (id: string): EmittedEvent => ({
  id,
  type: 'test.happened',
  category: 'application-action',
  actorId: id.split(':')[0] ?? id,
  emittedAt: preciseNow(),
  payload: {},
});

describe('TraceRecorder', () => {
  it('numbers events in arrival order', () => {
    const recorder = new TraceRecorder();
    recorder.record(emitted('b:1'));
    recorder.record(emitted('a:1'));
    expect(recorder.events.map((e) => [e.sequence, e.id])).toEqual([
      [1, 'b:1'],
      [2, 'a:1'],
    ]);
  });

  it('waits for a condition and gives up when aborted', async () => {
    const recorder = new TraceRecorder();
    const waiting = recorder.waitUntil(
      'one event',
      (e) => e.length === 1,
      AbortSignal.timeout(500),
    );
    recorder.record(emitted('a:1'));
    await expect(waiting).resolves.toBeUndefined();

    const abort = new AbortController();
    const never = recorder.waitUntil('two events', (e) => e.length === 2, abort.signal);
    abort.abort();
    await expect(never).rejects.toThrow('two events');
  });
});
