/** The message body: a customer who wants to pay for a number of items. */
export interface Customer {
  id: string;
  items: number;
}

export function encodeCustomer(customer: Customer): Buffer {
  return Buffer.from(JSON.stringify(customer));
}

/** A consumer cannot trust what is in a queue, so it checks before using it. */
export function decodeCustomer(content: Buffer): Customer {
  const value = JSON.parse(content.toString()) as Partial<Customer> | null;
  if (typeof value?.id !== 'string' || !Number.isInteger(value.items)) {
    throw new Error('not a customer');
  }
  return value as Customer;
}
