import type { EventSelector } from '@runtime-realms/trace/replay';
import type { SourceReference } from '@runtime-realms/trace/schema';

export interface StoryStep {
  id: string;
  /** The recorded event that ends this step. Without it, the step explains and nothing moves. */
  until?: EventSelector;
  /** The code this step is about, shown once its events have been replayed. */
  source: SourceReference;
}

export interface Experiment {
  /** Also the id of the lab scenario and its recording. */
  id: string;
  steps: StoryStep[];
}

const code = (file: string, anchor: string): SourceReference => ({ file: `src/${file}`, anchor });

const PUBLISH = code('producer.ts', 'publish-message');
const CONFIRM = code('producer.ts', 'publisher-confirm');
const TOPOLOGY = code('topology.ts', 'declare-topology');
const PREFETCH = code('consumer.ts', 'prefetch');
const RECEIVE = code('consumer.ts', 'receive-delivery');
const WORK_THEN_ACK = code('consumer.ts', 'work-then-ack');
const ACKNOWLEDGE = code('consumer.ts', 'acknowledge-message');
const KILL = code('run-scenario.ts', 'kill-consumer');

/**
 * Steps end at events chosen by meaning. Only rely on an order that every run has: events of
 * different processes interleave differently each time.
 */
export const EXPERIMENTS: Experiment[] = [
  {
    id: 'basic-queue',
    steps: [
      { id: 'opening', until: { type: 'topology.declared' }, source: TOPOLOGY },
      { id: 'first-customer', until: { type: 'message.processing.started' }, source: PUBLISH },
      {
        id: 'line-grows',
        until: { type: 'message.publish.confirmed', occurrence: 3 },
        source: CONFIRM,
      },
      { id: 'acknowledge', until: { type: 'message.ack.sent' }, source: ACKNOWLEDGE },
      { id: 'drain', until: { type: 'ledger.observed' }, source: RECEIVE },
    ],
  },
  {
    id: 'competing-consumers',
    steps: [
      { id: 'three-stalls', until: { type: 'topology.declared' }, source: TOPOLOGY },
      { id: 'sharing', until: { type: 'message.delivered', occurrence: 3 }, source: RECEIVE },
      { id: 'overtaking', until: { type: 'message.ack.sent', occurrence: 4 }, source: ACKNOWLEDGE },
      { id: 'finish-order', until: { type: 'ledger.observed' }, source: WORK_THEN_ACK },
    ],
  },
  {
    id: 'prefetch-1',
    steps: [
      { id: 'two-speeds', until: { type: 'topology.declared' }, source: PREFETCH },
      {
        id: 'one-at-a-time',
        until: { type: 'message.publish.confirmed', occurrence: 'last' },
        source: PREFETCH,
      },
      {
        id: 'faster-serves-more',
        until: { type: 'message.ack.sent', occurrence: 6 },
        source: ACKNOWLEDGE,
      },
      { id: 'result', until: { type: 'ledger.observed' }, source: PREFETCH },
    ],
  },
  {
    id: 'prefetch-5',
    steps: [
      { id: 'five-places', until: { type: 'topology.declared' }, source: PREFETCH },
      {
        id: 'handed-over',
        until: { type: 'message.delivered', occurrence: 'last' },
        source: RECEIVE,
      },
      {
        id: 'idle',
        until: { type: 'message.ack.sent', actor: 'cashier-1', occurrence: 'last' },
        source: WORK_THEN_ACK,
      },
      { id: 'result', until: { type: 'ledger.observed' }, source: PREFETCH },
    ],
  },
  {
    id: 'consumer-failure',
    steps: [
      { id: 'two-stalls', until: { type: 'topology.declared' }, source: TOPOLOGY },
      {
        id: 'charged',
        until: { type: 'message.processing.completed', actor: 'cashier-1', occurrence: 2 },
        source: WORK_THEN_ACK,
      },
      {
        id: 'killed',
        until: { type: 'process.exited', payload: { signal: 'SIGKILL' } },
        source: KILL,
      },
      {
        id: 'redelivered',
        until: { type: 'message.delivered', payload: { redelivered: true } },
        source: RECEIVE,
      },
      { id: 'charged-twice', until: { type: 'ledger.observed' }, source: WORK_THEN_ACK },
    ],
  },
];
