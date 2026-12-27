import type { LabEvent } from '../verify.ts';

/** Values the narrative may quote, by placeholder name. */
export type Facts = Record<string, string | number>;

/**
 * Reads from a recording everything that varies between runs, so that the text states what this
 * recording shows. Durations come from the processes' own clocks.
 */
export function findFacts(events: readonly LabEvent[]): Facts {
  const messages = (type: LabEvent['type'], actor?: string) =>
    events
      .filter((e) => e.type === type && (actor === undefined || e.actorId === actor))
      .map((e) => e.correlationId ?? '');
  const finished = messages('message.ack.sent');
  const samples = events.filter((e) => e.type === 'queue.observed').map((e) => e.payload);
  const published = events.find((e) => e.type === 'message.publish.requested');
  const lastAck = events.findLast((e) => e.type === 'message.ack.sent');
  const lastAckOfFirst = events.findLast(
    (e) => e.type === 'message.ack.sent' && e.actorId === 'cashier-1',
  );
  const redelivery = events.find((e) => e.type === 'message.delivered' && e.payload.redelivered);
  const charges = events.findLast((e) => e.type === 'ledger.observed')?.payload.charges ?? {};
  const [firstCustomer = ''] = messages('message.publish.requested');

  return {
    customers: finished.length,
    maxReady: Math.max(...samples.map(({ ready }) => ready)),
    maxUnacknowledged: Math.max(...samples.map(({ unacknowledged }) => unacknowledged)),
    seconds: (((lastAck?.emittedAtMs ?? 0) - (published?.emittedAtMs ?? 0)) / 1000).toFixed(1),
    servedBy1: messages('message.ack.sent', 'cashier-1').length,
    servedBy2: messages('message.ack.sent', 'cashier-2').length,
    leftWhenFirstIdle:
      finished.length - finished.lastIndexOf(lastAckOfFirst?.correlationId ?? '') - 1,
    firstCustomerFinished: finished.indexOf(firstCustomer) + 1,
    totalCharges: Object.values(charges).reduce((sum, count) => sum + count, 0),
    ...(redelivery?.correlationId && { interrupted: redelivery.correlationId }),
  };
}

/** Replaces each `{name}` in a text with the fact of that name. */
export function fillIn(text: string, facts: Facts): string {
  return text.replace(/\{(\w+)\}/g, (_, name: string) => {
    const fact = facts[name];
    if (fact === undefined) throw new Error(`The recording has no fact called "${name}"`);
    return String(fact);
  });
}
