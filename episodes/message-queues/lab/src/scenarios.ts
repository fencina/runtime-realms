import type { ConsumerSettings } from './consumer.ts';
import type { Customer } from './customer.ts';

export interface Scenario {
  customers: Customer[];
  arrivalIntervalMs: number;
  consumers: Omit<ConsumerSettings, 'ledgerFile'>[];
  /** Kill this consumer right after its nth charge, before it acknowledges. */
  failure?: { consumerId: string; afterCharge: number };
}

/** Customers with the given numbers of items, named in order of arrival. */
const customers = (...items: number[]): Customer[] =>
  items.map((count, index) => ({ id: `customer-${index + 1}`, items: count }));

export const SCENARIOS: Record<string, Scenario> = {
  // One cashier, and customers who arrive faster than they can be served.
  'basic-queue': {
    customers: customers(3, 2, 4, 1, 2),
    arrivalIntervalMs: 120,
    consumers: [{ id: 'cashier-1', prefetch: 1, msPerItem: 100, ackDelayMs: 40 }],
  },

  // Three cashiers of different speeds share one line. The first customer has a full cart.
  'competing-consumers': {
    customers: customers(8, 2, 1, 3, 2, 4, 1, 3, 2),
    arrivalIntervalMs: 60,
    consumers: [
      { id: 'cashier-1', prefetch: 1, msPerItem: 60, ackDelayMs: 30 },
      { id: 'cashier-2', prefetch: 1, msPerItem: 100, ackDelayMs: 30 },
      { id: 'cashier-3', prefetch: 1, msPerItem: 160, ackDelayMs: 30 },
    ],
  },

  // A fast and a slow cashier. The next scenario repeats this one with another prefetch.
  'prefetch-1': {
    customers: customers(2, 2, 2, 2, 2, 2, 2, 2, 2, 2),
    arrivalIntervalMs: 10,
    consumers: [
      { id: 'cashier-1', prefetch: 1, msPerItem: 40, ackDelayMs: 30 },
      { id: 'cashier-2', prefetch: 1, msPerItem: 240, ackDelayMs: 30 },
    ],
  },
  'prefetch-5': {
    customers: customers(2, 2, 2, 2, 2, 2, 2, 2, 2, 2),
    arrivalIntervalMs: 10,
    consumers: [
      { id: 'cashier-1', prefetch: 5, msPerItem: 40, ackDelayMs: 30 },
      { id: 'cashier-2', prefetch: 5, msPerItem: 240, ackDelayMs: 30 },
    ],
  },

  // One cashier dies after charging a customer and before acknowledging the message.
  'consumer-failure': {
    customers: customers(2, 2, 3, 2, 2, 1),
    arrivalIntervalMs: 80,
    consumers: [
      { id: 'cashier-1', prefetch: 1, msPerItem: 80, ackDelayMs: 150 },
      { id: 'cashier-2', prefetch: 1, msPerItem: 80, ackDelayMs: 150 },
    ],
    failure: { consumerId: 'cashier-1', afterCharge: 2 },
  },
};
