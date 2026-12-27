import { setTimeout as sleep } from 'node:timers/promises';
import type { Emit } from './instrumentation.ts';
import { QUEUE } from './topology.ts';

const PORT = process.env['LAB_MANAGEMENT_PORT'] ?? '15672';

// These options return current queue totals and skip the statistics database, which lags by seconds.
const URL = `http://127.0.0.1:${PORT}/api/queues/%2F?disable_stats=true&enable_queue_totals=true`;
const HEADERS = { authorization: `Basic ${btoa('lab:lab')}` };

export const SAMPLE_INTERVAL_MS = 25;

interface QueueTotals {
  name: string;
  messages_ready?: number;
  messages_unacknowledged?: number;
}

// #region observe-queue
/**
 * Asks the broker for the state of the queue again and again, and reports a sample whenever it
 * differs from the previous one. Changes shorter than the interval can go unseen.
 */
export async function observeQueue(emit: Emit, signal: AbortSignal): Promise<void> {
  let previous = '';
  while (!signal.aborted) {
    const response = await fetch(URL, { headers: HEADERS, signal: AbortSignal.timeout(2000) });
    if (!response.ok) throw new Error(`Management API answered ${response.status}`);
    const queues = (await response.json()) as QueueTotals[];
    const queue = queues.find(({ name }) => name === QUEUE);

    if (queue?.messages_ready !== undefined && queue.messages_unacknowledged !== undefined) {
      const sample = {
        ready: queue.messages_ready,
        unacknowledged: queue.messages_unacknowledged,
      };
      if (JSON.stringify(sample) !== previous) {
        previous = JSON.stringify(sample);
        emit('queue.observed', { at: 'src/broker-observer.ts#observe-queue', payload: sample });
      }
    }
    await sleep(SAMPLE_INTERVAL_MS);
  }
}
// #endregion
