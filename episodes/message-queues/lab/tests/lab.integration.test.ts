import { fork } from 'node:child_process';
import { on, once } from 'node:events';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { EmittedEvent } from '@runtime-realms/trace/recorder';
import { parseTrace } from '@runtime-realms/trace/schema';
import { describe, expect, it } from 'vitest';
import { expectLesson } from '../../tests/lessons.ts';
import { findProblems } from '../../verify.ts';
import { connectToBroker } from '../src/connection.ts';
import type { ConsumerSettings } from '../src/consumer.ts';
import { runScenario } from '../src/run-scenario.ts';
import { SCENARIOS } from '../src/scenarios.ts';
import { EXCHANGE, QUEUE, declareTopology } from '../src/topology.ts';

// These tests need the broker: run `pnpm lab:up` first. They assert what must always hold, not
// timings or which cashier served whom.
describe.each(Object.entries(SCENARIOS))('%s', (id, scenario) => {
  it('runs on a real broker and records a consistent trace', async () => {
    const recorder = await runScenario(scenario);
    const trace = recorder.finish({
      episodeId: 'message-queues',
      scenarioId: id,
      metadata: {
        sourceRevision: 'test',
        sourceHashes: {},
        infrastructure: {},
        configuration: { ...scenario },
      },
    });
    expect(parseTrace(JSON.parse(JSON.stringify(trace)))).toEqual(trace);
    expect(findProblems(trace)).toEqual([]);
    expectLesson(trace);
  });
});

it('a malformed message is rejected without requeueing, and the consumer keeps working', async () => {
  const connection = await connectToBroker('test');
  const channel = await connection.createConfirmChannel();
  await declareTopology(channel);
  channel.sendToQueue(QUEUE, Buffer.from('not json'), { messageId: 'malformed' });
  channel.sendToQueue(QUEUE, Buffer.from('{"id":"valid","items":0}'), { messageId: 'valid' });
  await channel.waitForConfirms();

  const settings: ConsumerSettings = {
    id: 'cashier-1',
    prefetch: 1,
    msPerItem: 1,
    ackDelayMs: 0,
    ledgerFile: join(await mkdtemp(join(tmpdir(), 'lab-test-')), 'ledger.txt'),
  };
  const consumer = fork(join(import.meta.dirname, '../src/consumer.ts'), [
    JSON.stringify(settings),
  ]);
  const outcomes: string[] = [];
  try {
    for await (const [event] of on(consumer, 'message', {
      signal: AbortSignal.timeout(10_000),
    }) as AsyncIterable<[EmittedEvent]>) {
      if (event.type === 'message.rejected' || event.type === 'message.ack.sent') {
        outcomes.push(`${event.type} ${event.correlationId}`);
      }
      if (outcomes.length === 2) break;
    }
    expect(outcomes).toEqual(['message.rejected malformed', 'message.ack.sent valid']);
    consumer.send('stop');
    expect(await once(consumer, 'close')).toEqual([0, null]);
    expect((await channel.checkQueue(QUEUE)).messageCount).toBe(0);
  } finally {
    consumer.kill('SIGKILL');
    await channel.deleteQueue(QUEUE);
    await channel.deleteExchange(EXCHANGE);
    await connection.close();
  }
});
