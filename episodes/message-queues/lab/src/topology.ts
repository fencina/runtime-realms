import type { Channel } from 'amqplib';

export const EXCHANGE = 'marketplace';
export const QUEUE = 'checkout.line';
export const ROUTING_KEY = 'checkout';

// #region declare-topology
/**
 * Declaring is idempotent, so the producer and every consumer do it on startup and none of them
 * depends on another having started first.
 */
export async function declareTopology(channel: Channel): Promise<void> {
  // Producers publish to an exchange, never straight to a queue.
  await channel.assertExchange(EXCHANGE, 'direct', { durable: true });
  // Durable: the queue definition survives a broker restart.
  await channel.assertQueue(QUEUE, { durable: true });
  // A direct exchange routes a message to the queues bound with the same routing key.
  await channel.bindQueue(QUEUE, EXCHANGE, ROUTING_KEY);
}
// #endregion
