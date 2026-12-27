import { describe, expect, it } from 'vitest';
import { TraceValidationError, parseTrace } from '../src/schema/index.ts';
import { syntheticEvent as event, syntheticTrace as trace } from './fixtures.ts';

describe('parseTrace', () => {
  it('accepts a valid trace', () => {
    const valid = trace([event(1), event(2, { causationId: 'tester:1' })]);
    expect(parseTrace(valid)).toEqual(valid);
  });

  it.each([
    ['another schema version', { ...trace(), schemaVersion: 2 }, /version 2/],
    ['data that is not a trace', null, /version undefined/],
    ['an empty recording', trace([]), /events/],
    ['a gap in the sequence', trace([event(1), event(3)]), /expected sequence 2/],
    ['duplicate ids', trace([event(1), event(2, { id: 'tester:1' })]), /duplicate/],
    ['an unknown cause', trace([event(1, { causationId: 'ghost:1' })]), /ghost:1/],
    [
      'an effect before its cause',
      trace([event(1, { causationId: 'tester:2' }), event(2)]),
      /cause/,
    ],
    [
      'an actor going back in time',
      trace([event(1), event(2, { emittedAtMs: 0 })]),
      /out of order/,
    ],
    ['unexpected fields', { ...trace(), extra: true }, /extra/],
  ])('rejects %s', (_name, data, message) => {
    expect(() => parseTrace(data)).toThrow(TraceValidationError);
    expect(() => parseTrace(data)).toThrow(message);
  });

  it('allows different actors to disagree about time', () => {
    const events = [event(1), event(2, { id: 'other:1', actorId: 'other', emittedAtMs: 0 })];
    expect(parseTrace(trace(events)).events).toHaveLength(2);
  });
});
