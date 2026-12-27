import { setTimeout as sleep } from 'node:timers/promises';
import { connect, type ChannelModel } from 'amqplib';

const PORT = process.env['LAB_AMQP_PORT'] ?? '5672';

// Credentials of the disposable local broker in docker-compose.yml. Real ones belong in a secret store.
const URL = `amqp://lab:lab@127.0.0.1:${PORT}`;

const ATTEMPTS = 10;

// #region connect
/** Connects to the broker, retrying for a few seconds in case it is still starting. */
export async function connectToBroker(name: string): Promise<ChannelModel> {
  for (let attempt = 1; ; attempt++) {
    try {
      // The name identifies this connection in RabbitMQ's management UI.
      return await connect(URL, { clientProperties: { connection_name: name } });
    } catch (error) {
      if (attempt === ATTEMPTS) {
        throw new Error(`No broker on port ${PORT}. Is "pnpm lab:up" running?`, { cause: error });
      }
      await sleep(100 * attempt);
    }
  }
}
// #endregion
