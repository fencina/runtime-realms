import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createReplay } from '@runtime-realms/trace/replay';
import { parseTrace } from '@runtime-realms/trace/schema';
import { describe, expect, it } from 'vitest';
import { EMPTY_SHOP, isUnacknowledged, reduceShop } from '../story/shop-state.ts';
import { parseLabEvents } from '../verify.ts';

const TRACES = join(import.meta.dirname, '../traces');

describe.each(await readdir(TRACES))('shop state derived from %s', async (file) => {
  const trace = parseTrace(JSON.parse(await readFile(join(TRACES, file), 'utf8')));
  const events = parseLabEvents(trace.events);
  const replay = createReplay(events, EMPTY_SHOP, reduceShop);

  it('ends with every customer served and the ledger matching the charges', () => {
    const { customers, ledger } = replay.stateAt(replay.length);
    expect(customers.length).toBeGreaterThan(0);
    for (const customer of customers) {
      expect(customer.place).toBe('done');
      expect(customer.charges).toBe(ledger?.[customer.id]);
    }
  });

  it('does not contradict the broker', () => {
    // A sample is taken slightly before or after neighbouring events are recorded, so it must match
    // the derived count at some cursor within 60 ms of the sample rather than at the exact position.
    for (const sample of events.filter((e) => e.type === 'queue.observed')) {
      const nearby = events
        .filter((e) => Math.abs(e.recordedAtMs - sample.recordedAtMs) <= 60)
        .flatMap((e) => [e.sequence - 1, e.sequence]);
      const derived = nearby.map((cursor) => {
        const { customers } = replay.stateAt(cursor);
        const unacknowledged = customers.filter(isUnacknowledged).length;
        const ready = customers.filter((c) =>
          ['line', 'arriving', 'interrupted'].includes(c.place),
        );
        return { ready: ready.length, unacknowledged };
      });
      expect(derived, `${sample.id}`).toContainEqual(sample.payload);
    }
  });
});
