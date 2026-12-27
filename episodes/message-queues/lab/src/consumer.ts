import { appendFile } from 'node:fs/promises';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import type { ConsumeMessage } from 'amqplib';
import { connectToBroker } from './connection.ts';
import { decodeCustomer, type Customer } from './customer.ts';
import { createEmitter, readSettings, sendToRecorder } from './instrumentation.ts';
import { QUEUE, declareTopology } from './topology.ts';

export interface ConsumerSettings {
  id: string;
  /** How many unacknowledged messages the broker may hand to this consumer. */
  prefetch: number;
  /** Time spent on each item. Different values give faster and slower cashiers. */
  msPerItem: number;
  /** Time between charging the customer and acknowledging the message. */
  ackDelayMs: number;
  /** Where charges are written: the side effect that outlives a crash. */
  ledgerFile: string;
}

const settings = readSettings<ConsumerSettings>();
const emit = createEmitter(settings.id, sendToRecorder);

// #region process-message
/** Scans the items, then charges the customer. */
async function checkOut(customer: Customer): Promise<void> {
  await sleep(customer.items * settings.msPerItem);
  await appendFile(settings.ledgerFile, `${customer.id}\n`);
}
// #endregion

async function serve(message: ConsumeMessage, deliveredEventId: string): Promise<void> {
  const id = String(message.properties.messageId);

  // #region reject-invalid
  let customer: Customer;
  try {
    customer = decodeCustomer(message.content);
  } catch (error) {
    // Retrying cannot fix a malformed message, so do not requeue it. With a dead-letter
    // exchange configured, the broker would move it there; here it is dropped.
    channel.reject(message, false);
    emit('message.rejected', {
      at: 'src/consumer.ts#reject-invalid',
      message: id,
      causedByEventId: deliveredEventId,
      payload: { reason: String(error) },
    });
    return;
  }
  // #endregion

  // #region work-then-ack
  const startedEventId = emit('message.processing.started', {
    at: 'src/consumer.ts#process-message',
    message: id,
    causedByEventId: deliveredEventId,
    payload: {},
  });
  await checkOut(customer);
  const completedEventId = emit('message.processing.completed', {
    at: 'src/consumer.ts#process-message',
    message: id,
    causedByEventId: startedEventId,
    payload: {},
  });

  // A crash here is the dangerous one: the customer has paid, but the broker does not know.
  await sleep(settings.ackDelayMs);

  // #region acknowledge-message
  // Only now may the broker forget the message. AMQP sends no reply to an ack.
  channel.ack(message);
  emit('message.ack.sent', {
    at: 'src/consumer.ts#acknowledge-message',
    message: id,
    causedByEventId: completedEventId,
    payload: { deliveryTag: message.fields.deliveryTag },
  });
  // #endregion
  // #endregion
}

emit('process.started', { payload: {} });
const connection = await connectToBroker(settings.id);
const channel = await connection.createChannel();
await declareTopology(channel);

// #region prefetch
// The broker stops delivering to this consumer while this many messages are unacknowledged.
await channel.prefetch(settings.prefetch);
// #endregion

// One cashier serves one customer at a time, however many the broker has already handed over.
let work = Promise.resolve();

// #region receive-delivery
const { consumerTag } = await channel.consume(
  QUEUE,
  (message) => {
    // The broker cancelled the subscription, for example because the queue was deleted.
    if (!message) throw new Error('Subscription cancelled by the broker');

    const deliveredEventId = emit('message.delivered', {
      at: 'src/consumer.ts#receive-delivery',
      message: String(message.properties.messageId),
      causedByEventId: message.properties.headers?.['x-caused-by-event-id'] as string | undefined,
      payload: {
        deliveryTag: message.fields.deliveryTag,
        redelivered: message.fields.redelivered,
      },
    });
    work = work.then(() => serve(message, deliveredEventId));
  },
  { noAck: false }, // Manual acknowledgement: receiving a message is not the same as handling it.
);
// #endregion
emit('consumer.subscribed', {
  at: 'src/consumer.ts#prefetch',
  payload: { queue: QUEUE, prefetch: settings.prefetch },
});

// #region shut-down
// Stop taking new messages, finish the ones in hand, then disconnect.
await once(process, 'message');
await channel.cancel(consumerTag);
await work;
await channel.close();
await connection.close();
process.disconnect?.();
// #endregion
