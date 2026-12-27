import type { EventCategory } from '@runtime-realms/trace/schema';
import { z } from 'zod';

const empty = z.strictObject({});
const count = z.int().nonnegative();

/** Every event this episode records: what kind of knowledge it is, and the shape of its payload. */
export const EVENTS = {
  'process.started': { category: 'process-lifecycle', payload: empty },
  'process.killed': {
    category: 'process-lifecycle',
    payload: z.strictObject({ processId: z.string(), signal: z.string() }),
  },
  'process.exited': {
    category: 'process-lifecycle',
    payload: z.strictObject({
      processId: z.string(),
      code: z.int().nullable(),
      signal: z.string().nullable(),
    }),
  },
  'topology.declared': {
    category: 'broker-confirmation',
    payload: z.strictObject({ exchange: z.string(), queue: z.string(), routingKey: z.string() }),
  },
  'consumer.subscribed': {
    category: 'broker-confirmation',
    payload: z.strictObject({ queue: z.string(), prefetch: count }),
  },
  'message.publish.requested': {
    category: 'application-action',
    payload: z.strictObject({ exchange: z.string(), routingKey: z.string(), items: count }),
  },
  'message.publish.confirmed': { category: 'broker-confirmation', payload: empty },
  'message.delivered': {
    category: 'broker-delivery',
    payload: z.strictObject({ deliveryTag: count, redelivered: z.boolean() }),
  },
  'message.processing.started': { category: 'application-action', payload: empty },
  'message.processing.completed': { category: 'processing-result', payload: empty },
  'message.ack.sent': {
    category: 'application-action',
    payload: z.strictObject({ deliveryTag: count }),
  },
  'message.rejected': {
    category: 'application-action',
    payload: z.strictObject({ reason: z.string() }),
  },
  'queue.observed': {
    category: 'observation',
    payload: z.strictObject({ ready: count, unacknowledged: count }),
  },
  'ledger.observed': {
    category: 'observation',
    payload: z.strictObject({ charges: z.record(z.string(), count) }),
  },
} as const satisfies Record<string, { category: EventCategory; payload: z.ZodType }>;

export type LabEventType = keyof typeof EVENTS;
export type LabPayload<T extends LabEventType> = z.infer<(typeof EVENTS)[T]['payload']>;
