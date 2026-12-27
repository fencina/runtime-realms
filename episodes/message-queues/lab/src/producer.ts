import { setTimeout as sleep } from 'node:timers/promises';
import type { ConfirmChannel } from 'amqplib';
import { connectToBroker } from './connection.ts';
import { encodeCustomer, type Customer } from './customer.ts';
import { createEmitter, readSettings, sendToRecorder } from './instrumentation.ts';
import { EXCHANGE, QUEUE, ROUTING_KEY, declareTopology } from './topology.ts';

export interface ProducerSettings {
  id: string;
  customers: Customer[];
  arrivalIntervalMs: number;
}

const settings = readSettings<ProducerSettings>();
const emit = createEmitter(settings.id, sendToRecorder);

// #region publish-message
function publish(channel: ConfirmChannel, customer: Customer): Promise<void> {
  const requestedEventId = emit('message.publish.requested', {
    at: 'src/producer.ts#publish-message',
    message: customer.id,
    payload: { exchange: EXCHANGE, routingKey: ROUTING_KEY, items: customer.items },
  });

  return new Promise((resolve, reject) => {
    channel.publish(
      EXCHANGE,
      ROUTING_KEY,
      encodeCustomer(customer),
      {
        messageId: customer.id,
        persistent: true, // Ask the broker to write the message to disk.
        mandatory: true, // Return the message if no queue is bound for it.
        headers: { 'x-caused-by-event-id': requestedEventId },
      },
      // #region publisher-confirm
      (error) => {
        // The broker has taken responsibility for the message. No consumer is involved yet.
        if (error) return reject(error);
        emit('message.publish.confirmed', {
          at: 'src/producer.ts#publisher-confirm',
          message: customer.id,
          causedByEventId: requestedEventId,
          payload: {},
        });
        resolve();
      },
      // #endregion
    );
  });
}
// #endregion

emit('process.started', { payload: {} });
const connection = await connectToBroker(settings.id);
// On a confirm channel the broker reports the fate of every published message.
const channel = await connection.createConfirmChannel();

// An unroutable message is returned and then confirmed, so the confirm alone would hide the problem.
channel.on('return', (message) => {
  throw new Error(`No queue for message ${message.properties.messageId}`);
});

await declareTopology(channel);
emit('topology.declared', {
  at: 'src/topology.ts#declare-topology',
  payload: { exchange: EXCHANGE, queue: QUEUE, routingKey: ROUTING_KEY },
});

const confirms: Promise<void>[] = [];
for (const customer of settings.customers) {
  // Publishing does not wait for a cashier, or even for the previous confirm.
  confirms.push(publish(channel, customer));
  await sleep(settings.arrivalIntervalMs);
}
await Promise.all(confirms);

await channel.close();
await connection.close();
process.disconnect?.();
