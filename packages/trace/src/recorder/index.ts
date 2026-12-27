import {
  TRACE_SCHEMA_VERSION,
  parseTrace,
  type ExecutionEvent,
  type ExecutionTrace,
  type TraceMetadata,
} from '../schema/index.ts';

/** An event as its emitter describes it. `emittedAt` is Unix time in milliseconds. */
export type EmittedEvent = Omit<ExecutionEvent, 'sequence' | 'emittedAtMs' | 'recordedAtMs'> & {
  emittedAt: number;
};

/** Unix time in milliseconds with sub-millisecond precision; never goes backwards in a process. */
export const preciseNow = () => performance.timeOrigin + performance.now();

const round = (ms: number) => Math.round(ms * 1000) / 1000;

/** Collects events in arrival order and turns them into a validated trace. */
export class TraceRecorder {
  readonly events: ExecutionEvent[] = [];
  #startedAt = preciseNow();
  #listeners = new Set<(event: ExecutionEvent) => void>();

  record({ emittedAt, ...event }: EmittedEvent): ExecutionEvent {
    const recorded: ExecutionEvent = {
      ...event,
      sequence: this.events.length + 1,
      emittedAtMs: round(emittedAt - this.#startedAt),
      recordedAtMs: round(preciseNow() - this.#startedAt),
    };
    this.events.push(recorded);
    for (const listener of [...this.#listeners]) listener(recorded);
    return recorded;
  }

  /** Resolves once `condition` holds, checking now and after every event. */
  waitUntil(
    description: string,
    condition: (events: readonly ExecutionEvent[]) => boolean,
    signal: AbortSignal,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const finish = (error?: Error) => {
        this.#listeners.delete(check);
        signal.removeEventListener('abort', abort);
        if (error) reject(error);
        else resolve();
      };
      const abort = () =>
        finish(new Error(`Stopped waiting until ${description}`, { cause: signal.reason }));
      const check = () => {
        if (condition(this.events)) finish();
      };
      this.#listeners.add(check);
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort();
      else check();
    });
  }

  finish(details: {
    episodeId: string;
    scenarioId: string;
    metadata: Omit<TraceMetadata, 'recordedAt'>;
  }): ExecutionTrace {
    const recordedAt = new Date(this.#startedAt).toISOString();
    return parseTrace({
      schemaVersion: TRACE_SCHEMA_VERSION,
      origin: 'real',
      traceId: `${details.scenarioId}-${recordedAt.replace(/\W/g, '').toLowerCase()}`,
      episodeId: details.episodeId,
      scenarioId: details.scenarioId,
      metadata: { recordedAt, ...details.metadata },
      events: this.events,
    });
  }
}
