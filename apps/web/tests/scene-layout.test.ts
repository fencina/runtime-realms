import { readdirSync, readFileSync } from 'node:fs';
import { EMPTY_SHOP, reduceShop } from '@runtime-realms/episode-message-queues/story/shop-state.ts';
import { parseLabEvents } from '@runtime-realms/episode-message-queues/verify.ts';
import { createReplay } from '@runtime-realms/trace/replay';
import { parseTrace } from '@runtime-realms/trace/schema';
import { describe, expect, it } from 'vitest';
import { layOutShop, STAGE } from '../src/player/scene-layout.ts';

const TRACES = new URL('../../../episodes/message-queues/traces/', import.meta.url);

/** The scene after each event of a published recording. */
function scenesOf(file: string) {
  const trace = parseTrace(JSON.parse(readFileSync(new URL(file, TRACES), 'utf8')));
  const events = parseLabEvents(trace.events);
  const replay = createReplay(events, EMPTY_SHOP, reduceShop);
  return events.map((event, index) => ({ event, ...layOutShop(replay.stateAt(index + 1)) }));
}

describe.each(readdirSync(TRACES))('the scene of %s', (file) => {
  const scenes = scenesOf(file);

  it('keeps everyone on stage and apart from each other', () => {
    for (const { event, customers } of scenes) {
      const present = customers.filter(({ actor }) => actor.place !== 'done');
      for (const [index, a] of present.entries()) {
        expect(a.x, event.id).toBeGreaterThanOrEqual(8);
        expect(a.x, event.id).toBeLessThanOrEqual(STAGE.width - 8);
        expect(a.y, event.id).toBeLessThanOrEqual(STAGE.height);
        for (const b of present.slice(index + 1)) {
          const apart = Math.abs(a.x - b.x) >= 14 || Math.abs(a.y - b.y) >= 20;
          expect(apart, `${event.id}: ${a.actor.id} covers ${b.actor.id}`).toBe(true);
        }
      }
    }
  });

  it('never shows a cashier holding more customers than the prefetch has places', () => {
    for (const { event, cashiers, customers } of scenes) {
      for (const { actor, slots } of cashiers) {
        const held = customers.filter(
          (c) =>
            c.actor.cashierId === actor.id && ['held', 'checkout', 'paid'].includes(c.actor.place),
        );
        for (const { x, y } of held) expect(slots, event.id).toContainEqual({ x, y });
      }
    }
  });
});

it('sends an interrupted customer back to the front of the line', () => {
  const killed = scenesOf('consumer-failure.json').find(
    ({ event }) => event.type === 'process.killed',
  );
  const line = killed?.customers.filter(({ actor }) =>
    ['line', 'interrupted'].includes(actor.place),
  );
  const front = line?.reduce((a, b) => (b.x > a.x ? b : a));
  expect(line?.length).toBeGreaterThan(1);
  expect(front?.actor.place).toBe('interrupted');
});
