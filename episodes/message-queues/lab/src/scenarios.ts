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
};
