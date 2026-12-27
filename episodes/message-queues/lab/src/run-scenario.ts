import { fork, type ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { TraceRecorder, type EmittedEvent } from '@runtime-realms/trace/recorder';
import type { ExecutionEvent } from '@runtime-realms/trace/schema';
import { observeQueue } from './broker-observer.ts';
import { connectToBroker } from './connection.ts';
import { createEmitter } from './instrumentation.ts';
import type { ProducerSettings } from './producer.ts';
import type { ConsumerSettings } from './consumer.ts';
import type { Scenario } from './scenarios.ts';
import { EXCHANGE, QUEUE } from './topology.ts';

const TIMEOUT_MS = 30_000;

/** Runs a scenario against the real broker and returns everything that was recorded. */
export async function runScenario(scenario: Scenario): Promise<TraceRecorder> {
  const workspace = await mkdtemp(join(tmpdir(), 'message-queues-lab-'));
  const ledgerFile = join(workspace, 'ledger.txt');
  const children = new Map<string, ChildProcess>();
  const exits: Promise<unknown>[] = [];
  const failed = new AbortController();
  const deadline = AbortSignal.any([failed.signal, AbortSignal.timeout(TIMEOUT_MS)]);

  await deleteTopology();
  const recorder = new TraceRecorder();
  const record = (event: EmittedEvent) => recorder.record(event);
  const emit = createEmitter('lab', record);

  const start = (file: string, settings: ProducerSettings | ConsumerSettings) => {
    const child = fork(join(import.meta.dirname, file), [JSON.stringify(settings)]);
    children.set(settings.id, child);
    child.on('message', (event) => {
      const { type, actorId } = recorder.record(event as EmittedEvent);
      if (type === 'message.processing.completed') killIfPlanned(actorId);
    });
    exits.push(
      once(child, 'close').then(([code, signal]: (number | string | null)[]) => {
        emit('process.exited', {
          at: 'src/run-scenario.ts#kill-consumer',
          payload: {
            processId: settings.id,
            code: code as number | null,
            signal: signal as string | null,
          },
        });
        const planned = settings.id === scenario.failure?.consumerId && signal === 'SIGKILL';
        if (code !== 0 && !planned) failed.abort(new Error(`${settings.id} stopped unexpectedly`));
      }),
    );
  };

  // #region kill-consumer
  let charges = 0;
  /** SIGKILL cannot be caught, so the consumer has no chance to acknowledge or say goodbye. */
  function killIfPlanned(consumerId: string): void {
    const { failure } = scenario;
    if (consumerId !== failure?.consumerId || ++charges !== failure.afterCharge) return;
    children.get(consumerId)?.kill('SIGKILL');
    emit('process.killed', {
      at: 'src/run-scenario.ts#kill-consumer',
      payload: { processId: consumerId, signal: 'SIGKILL' },
    });
  }
  // #endregion

  const stopObserving = new AbortController();
  let observing: Promise<void> | undefined;
  try {
    for (const consumer of scenario.consumers) start('consumer.ts', { ...consumer, ledgerFile });
    const isSubscribed = (event: ExecutionEvent) => event.type === 'consumer.subscribed';
    await recorder.waitUntil(
      'every consumer has subscribed',
      (events) => events.filter(isSubscribed).length === scenario.consumers.length,
      deadline,
    );

    observing = observeQueue(createEmitter('observer', record), stopObserving.signal);
    observing.catch((error: unknown) => failed.abort(error));

    const { customers, arrivalIntervalMs } = scenario;
    start('producer.ts', { id: 'producer', customers, arrivalIntervalMs });

    await recorder.waitUntil(
      'every message was acknowledged and the broker reports an empty queue',
      (events) => {
        const acked = new Set(
          events.filter((e) => e.type === 'message.ack.sent').map((e) => e.correlationId),
        );
        const sample = events.findLast((e) => e.type === 'queue.observed')?.payload;
        return (
          acked.size === customers.length &&
          sample?.['ready'] === 0 &&
          sample['unacknowledged'] === 0
        );
      },
      deadline,
    );

    for (const child of children.values()) if (child.connected) child.send('stop');
    await recorder.waitUntil(
      'every process has exited',
      (events) => events.filter((e) => e.type === 'process.exited').length === children.size,
      deadline,
    );
    if (failed.signal.aborted) throw failed.signal.reason;

    emit('ledger.observed', { payload: { charges: await readLedger(ledgerFile) } });
    return recorder;
  } finally {
    stopObserving.abort();
    for (const child of children.values()) child.kill('SIGKILL');
    await Promise.allSettled([...exits, observing]);
    await rm(workspace, { recursive: true });
    await deleteTopology();
  }
}

/** Counts how many times each customer was charged. */
async function readLedger(file: string): Promise<Record<string, number>> {
  const charges: Record<string, number> = {};
  for (const id of (await readFile(file, 'utf8')).trimEnd().split('\n')) {
    charges[id] = (charges[id] ?? 0) + 1;
  }
  return charges;
}

/** Starts and ends every run without leftovers, so runs cannot influence each other. */
async function deleteTopology(): Promise<void> {
  const connection = await connectToBroker('lab-cleanup');
  const channel = await connection.createChannel();
  await channel.deleteQueue(QUEUE);
  await channel.deleteExchange(EXCHANGE);
  await connection.close();
}
