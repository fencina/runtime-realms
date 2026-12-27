import type { ExecutionEvent, ExecutionTrace } from '@runtime-realms/trace/schema';
import { EVENTS, type LabEventType, type LabPayload } from './events.ts';

/** An event whose payload is known from its type. */
export type LabEvent = {
  [T in LabEventType]: Omit<ExecutionEvent, 'type' | 'payload'> & {
    type: T;
    payload: LabPayload<T>;
  };
}[LabEventType];

/** Checks that events belong to this episode's vocabulary and gives them precise types. */
export function parseLabEvents(events: readonly ExecutionEvent[]): LabEvent[] {
  return events.map((event) => {
    const definition = EVENTS[event.type as LabEventType] as
      (typeof EVENTS)[LabEventType] | undefined;
    if (!definition) throw new Error(`${event.id}: unknown event type ${event.type}`);
    if (event.category !== definition.category) throw new Error(`${event.id}: wrong category`);
    const payload = definition.payload.safeParse(event.payload);
    if (!payload.success) throw new Error(`${event.id}: ${payload.error.message}`);
    return event as LabEvent;
  });
}

interface RecordedScenario {
  customers: { id: string }[];
  consumers: { id: string; prefetch: number }[];
  failure?: { consumerId: string };
}

/**
 * Checks what must hold for every run, whatever the timing or the assignment of customers to
 * cashiers. Returns the problems found.
 */
export function findProblems(trace: ExecutionTrace): string[] {
  const events = parseLabEvents(trace.events);
  const scenario = trace.metadata.configuration as unknown as RecordedScenario;
  const customers = scenario.customers.map(({ id }) => id);
  const problems: string[] = [];
  const check = (holds: boolean, problem: string) => {
    if (!holds) problems.push(problem);
  };
  const countOf = (type: LabEventType, message: string) =>
    events.filter((e) => e.type === type && e.correlationId === message).length;

  for (const id of customers) {
    check(countOf('message.publish.requested', id) === 1, `${id} was not published once`);
    check(countOf('message.publish.confirmed', id) === 1, `${id} was not confirmed once`);
    check(countOf('message.ack.sent', id) === 1, `${id} was not acknowledged once`);
  }

  // Follow which deliveries each consumer holds without having acknowledged them.
  const held = new Map(scenario.consumers.map(({ id }) => [id, new Set<string>()]));
  const interrupted = new Set<string>();
  for (const event of events) {
    const message = event.correlationId ?? '';
    const holding = held.get(event.actorId);
    if (event.type === 'consumer.subscribed') {
      const configured = scenario.consumers.find(({ id }) => id === event.actorId)?.prefetch;
      check(event.payload.prefetch === configured, `${event.actorId} used another prefetch`);
    } else if (event.type === 'message.delivered' && holding) {
      holding.add(message);
      const limit = scenario.consumers.find(({ id }) => id === event.actorId)?.prefetch ?? 0;
      check(holding.size <= limit, `${event.id}: ${event.actorId} holds more than its prefetch`);
      check(
        event.payload.redelivered === interrupted.delete(message),
        `${event.id}: unexpected redelivered flag for ${message}`,
      );
    } else if (event.type === 'message.ack.sent') {
      check(holding?.delete(message) === true, `${event.id}: acknowledged without a delivery`);
    } else if (event.type === 'process.killed') {
      const lost = held.get(event.payload.processId);
      check(Boolean(lost?.size), 'the killed consumer held no message');
      lost?.forEach((id) => interrupted.add(id));
      lost?.clear();
    } else if (event.type === 'queue.observed') {
      const { ready, unacknowledged } = event.payload;
      const capacity = scenario.consumers.reduce((sum, { prefetch }) => sum + prefetch, 0);
      check(unacknowledged <= capacity, `${event.id}: more unacknowledged than prefetch allows`);
      check(
        ready + unacknowledged <= customers.length,
        `${event.id}: more messages than published`,
      );
    }
  }
  check(interrupted.size === 0, 'an interrupted message was never redelivered');

  const killed = events.filter((e) => e.type === 'process.killed').map((e) => e.payload.processId);
  const planned = scenario.failure ? [scenario.failure.consumerId] : [];
  check(killed.join() === planned.join(), 'the failure did not happen as configured');

  const last = events.findLast((e) => e.type === 'queue.observed')?.payload;
  check(
    last?.ready === 0 && last.unacknowledged === 0,
    'the queue was not observed empty at the end',
  );

  const ledger = events.findLast((e) => e.type === 'ledger.observed')?.payload.charges ?? {};
  for (const id of customers) {
    const completed = countOf('message.processing.completed', id);
    check(ledger[id] === completed, `${id}: ledger disagrees with completed processing`);
  }
  return problems;
}
