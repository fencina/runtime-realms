import type { EventSelector } from '@runtime-realms/trace/replay';

export interface StoryStep {
  id: string;
  /** The recorded event that ends this step. Without it, the step explains and nothing moves. */
  until?: EventSelector;
}

export interface Experiment {
  /** Also the id of the lab scenario and its recording. */
  id: string;
  steps: StoryStep[];
}

export const EXPERIMENTS: Experiment[] = [
  {
    id: 'basic-queue',
    steps: [
      { id: 'opening', until: { type: 'topology.declared' } },
      { id: 'first-customer', until: { type: 'message.processing.started' } },
      { id: 'line-grows', until: { type: 'message.publish.confirmed', occurrence: 3 } },
      { id: 'acknowledge', until: { type: 'message.ack.sent' } },
      { id: 'drain', until: { type: 'ledger.observed' } },
    ],
  },
];
