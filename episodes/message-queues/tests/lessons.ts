import { resolveSteps } from '@runtime-realms/trace/replay';
import type { ExecutionTrace } from '@runtime-realms/trace/schema';
import { expect } from 'vitest';
import { EXPERIMENTS } from '../story/experiments.ts';
import { parseLabEvents, type LabEvent } from '../verify.ts';

/**
 * What the article claims about each experiment. Checked on the published recordings and, by the
 * integration tests, on fresh runs: a claim that only held once would not be worth teaching.
 */
export const LESSONS: Record<string, (events: LabEvent[]) => void> = {
  'basic-queue': (events) => {
    const samples = events.filter((e) => e.type === 'queue.observed');
    // The broker absorbs customers who arrive while the only cashier is busy.
    expect(Math.max(...samples.map((e) => e.payload.ready))).toBeGreaterThanOrEqual(2);
    // The producer hears its last confirm long before the last customer has been served.
    expect(last(events, 'message.publish.confirmed')).toBeLessThan(
      last(events, 'message.processing.completed'),
    );
    // With one consumer, customers are served in the order they arrived.
    expect(messages(events, 'message.ack.sent')).toEqual(
      messages(events, 'message.publish.requested'),
    );
  },

  'competing-consumers': (events) => {
    expect(
      new Set(events.filter((e) => e.type === 'message.delivered').map((e) => e.actorId)).size,
    ).toBe(3);
    expect(messages(events, 'message.processing.completed')).not.toEqual(
      messages(events, 'message.publish.requested'),
    );
  },

  'prefetch-1': (events) => {
    expect(served(events, 'cashier-1')).toBeGreaterThan(served(events, 'cashier-2'));
    expect(largestUnacknowledgedSample(events)).toBeLessThanOrEqual(2);
  },

  'prefetch-5': (events) => {
    // The broker hands out everything at once, half to each, regardless of speed.
    expect(served(events, 'cashier-1')).toBe(5);
    expect(served(events, 'cashier-2')).toBe(5);
    expect(largestUnacknowledgedSample(events)).toBeGreaterThan(2);
    // The fast cashier is finished while the slow one still has several customers waiting.
    const lastByFast = events.findLast(
      (e) => e.type === 'message.ack.sent' && e.actorId === 'cashier-1',
    );
    const stillHeld = events.filter(
      (e) => e.type === 'message.ack.sent' && e.sequence > (lastByFast?.sequence ?? 0),
    );
    expect(stillHeld.length).toBeGreaterThanOrEqual(2);
  },

  'consumer-failure': (events) => {
    const [redelivery, ...others] = events.filter(
      (e) => e.type === 'message.delivered' && e.payload.redelivered,
    );
    expect(others).toEqual([]);
    expect(redelivery?.actorId).toBe('cashier-2');
    // Requeued because the connection was lost. Nobody asked for it.
    expect(events.some((e) => e.type === 'message.rejected')).toBe(false);
    // At-least-once delivery, seen from the customer's side.
    const charges = events.findLast((e) => e.type === 'ledger.observed')?.payload.charges ?? {};
    const chargedTwice = Object.keys(charges).filter((id) => charges[id] === 2);
    expect(chargedTwice).toEqual([redelivery?.correlationId]);
  },
};

export function expectLesson(trace: ExecutionTrace): void {
  const lesson = LESSONS[trace.scenarioId];
  if (!lesson) throw new Error(`Describe in lessons.ts what ${trace.scenarioId} demonstrates`);
  lesson(parseLabEvents(trace.events));

  // The steps must fit any run, or recording again could break the story. This throws if not.
  const steps = EXPERIMENTS.find(({ id }) => id === trace.scenarioId)?.steps ?? [];
  expect(resolveSteps(trace.events, steps).at(-1)?.to).toBe(trace.events.length);
}

const messages = (events: LabEvent[], type: LabEvent['type']) =>
  events.filter((e) => e.type === type).map((e) => e.correlationId);
const last = (events: LabEvent[], type: LabEvent['type']) =>
  events.findLast((e) => e.type === type)?.sequence ?? NaN;
const served = (events: LabEvent[], cashier: string) =>
  events.filter((e) => e.type === 'message.ack.sent' && e.actorId === cashier).length;
const largestUnacknowledgedSample = (events: LabEvent[]) =>
  Math.max(
    ...events.filter((e) => e.type === 'queue.observed').map((e) => e.payload.unacknowledged),
  );
