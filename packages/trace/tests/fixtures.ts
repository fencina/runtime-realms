import type { ExecutionEvent, ExecutionTrace } from '../src/schema/index.ts';

/** SYNTHETIC test data. It does not come from a broker and must never be published. */
export function syntheticEvent(
  sequence: number,
  over: Partial<ExecutionEvent> = {},
): ExecutionEvent {
  return {
    id: `tester:${sequence}`,
    sequence,
    type: 'test.happened',
    category: 'application-action',
    actorId: 'tester',
    emittedAtMs: sequence,
    recordedAtMs: sequence,
    payload: {},
    ...over,
  };
}

export function syntheticTrace(events: ExecutionEvent[] = [syntheticEvent(1)]): ExecutionTrace {
  return {
    schemaVersion: 1,
    origin: 'synthetic',
    traceId: 'synthetic',
    episodeId: 'test',
    scenarioId: 'test',
    metadata: {
      recordedAt: '2026-01-01T00:00:00.000Z',
      sourceRevision: 'none',
      sourceHashes: {},
      infrastructure: {},
      configuration: {},
    },
    events,
  };
}
