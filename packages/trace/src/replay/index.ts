import type { ExecutionEvent } from '../schema/index.ts';

/**
 * Replays recorded events. A cursor is the number of events applied so far: 0 is before the first
 * event and `length` is after the last. State is a pure function of the cursor, so moving backwards
 * is as reliable as moving forwards.
 *
 * This reconstructs what was recorded. It knows nothing about how the infrastructure behaves.
 */
export interface Replay<State> {
  readonly length: number;
  stateAt(cursor: number): State;
}

export function createReplay<Event, State>(
  events: readonly Event[],
  initial: State,
  reduce: (state: State, event: Event) => State,
): Replay<State> {
  const states = [initial];
  for (const event of events) states.push(reduce(states.at(-1) as State, event));
  return {
    length: events.length,
    stateAt(cursor) {
      const state = states[cursor];
      if (state === undefined) throw new RangeError(`Cursor ${cursor} is outside the recording`);
      return state;
    },
  };
}

/**
 * Finds an event by meaning instead of by position, so that a new recording does not break the
 * narrative. All given fields must match.
 */
export interface EventSelector {
  type: string;
  message?: string;
  actor?: string;
  payload?: Record<string, unknown>;
  /** Which match to use, starting at 1. Defaults to the first; `last` takes the final one. */
  occurrence?: number | 'last';
}

export function selectEvent(
  events: readonly ExecutionEvent[],
  { type, message, actor, payload = {}, occurrence = 1 }: EventSelector,
): ExecutionEvent {
  const matches = events.filter(
    (event) =>
      event.type === type &&
      (message === undefined || event.correlationId === message) &&
      (actor === undefined || event.actorId === actor) &&
      Object.entries(payload).every(([key, value]) => event.payload[key] === value),
  );
  const match = occurrence === 'last' ? matches.at(-1) : matches[occurrence - 1];
  if (!match) {
    const wanted = JSON.stringify({ type, message, actor, payload, occurrence });
    throw new Error(`No recorded event matches ${wanted}`);
  }
  return match;
}

/** The part of a recording that a narrative step covers: events after `from`, up to `to`. */
export interface StepRange {
  from: number;
  to: number;
}

/** Turns the event that ends each step into consecutive ranges. */
export function resolveSteps(
  events: readonly ExecutionEvent[],
  steps: readonly { id: string; until?: EventSelector }[],
): StepRange[] {
  let from = 0;
  return steps.map(({ id, until }) => {
    const to = until ? selectEvent(events, until).sequence : from;
    if (to < from) throw new Error(`Step "${id}" ends before the previous step does`);
    const range = { from, to };
    from = to;
    return range;
  });
}
