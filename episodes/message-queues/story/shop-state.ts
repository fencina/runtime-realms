import type { LabEvent } from '../verify.ts';

/**
 * What the scene shows, derived from the recorded events. Apart from `sample`, which is what the
 * broker reported, these are our inferences from application events, and the UI labels them so.
 */
export interface ShopState {
  customers: CustomerState[];
  cashiers: CashierState[];
  sample?: { ready: number; unacknowledged: number; atMs: number };
  ledger?: Record<string, number>;
}

export interface CustomerState {
  id: string;
  items: number;
  place:
    /** Published, with no confirm recorded yet. */
    | 'arriving'
    /** Confirmed, with no delivery recorded yet. */
    | 'line'
    /** Delivered to a cashier who is busy with someone else. */
    | 'held'
    /** Being processed. */
    | 'checkout'
    /** Processed but not acknowledged. */
    | 'paid'
    /** The cashier died before acknowledging; no redelivery recorded yet. */
    | 'interrupted'
    /** Acknowledgement sent. */
    | 'done';
  cashierId?: string;
  confirmed: boolean;
  redelivered: boolean;
  charges: number;
}

export interface CashierState {
  id: string;
  prefetch: number;
  status: 'open' | 'closed' | 'crashed';
}

export const EMPTY_SHOP: ShopState = { customers: [], cashiers: [] };

const HELD_PLACES = new Set<CustomerState['place']>(['held', 'checkout', 'paid']);

/** Whether a customer has been delivered to a cashier and not yet acknowledged. */
export const isUnacknowledged = (customer: CustomerState) => HELD_PLACES.has(customer.place);

export function reduceShop(state: ShopState, event: LabEvent): ShopState {
  const customer = (change: (current: CustomerState) => Partial<CustomerState>): ShopState => ({
    ...state,
    customers: state.customers.map((c) =>
      c.id === event.correlationId ? { ...c, ...change(c) } : c,
    ),
  });
  const cashier = (id: string, status: CashierState['status']): ShopState => ({
    ...state,
    cashiers: state.cashiers.map((c) => (c.id === id ? { ...c, status } : c)),
  });

  switch (event.type) {
    case 'consumer.subscribed': {
      const { prefetch } = event.payload;
      const cashiers = [
        ...state.cashiers,
        { id: event.actorId, prefetch, status: 'open' as const },
      ];
      return { ...state, cashiers: cashiers.sort((a, b) => a.id.localeCompare(b.id)) };
    }
    case 'message.publish.requested': {
      const arrival: CustomerState = {
        id: event.correlationId ?? event.id,
        items: event.payload.items,
        place: 'arriving',
        confirmed: false,
        redelivered: false,
        charges: 0,
      };
      return { ...state, customers: [...state.customers, arrival] };
    }
    case 'message.publish.confirmed':
      // The delivery can be recorded before the confirm: they reach different processes.
      return customer((c) => ({
        confirmed: true,
        place: c.place === 'arriving' ? 'line' : c.place,
      }));
    case 'message.delivered':
      return customer(() => ({
        place: 'held',
        cashierId: event.actorId,
        redelivered: event.payload.redelivered,
      }));
    case 'message.processing.started':
      return customer(() => ({ place: 'checkout' }));
    case 'message.processing.completed':
      return customer((c) => ({ place: 'paid', charges: c.charges + 1 }));
    case 'message.ack.sent':
    case 'message.rejected':
      return customer(() => ({ place: 'done' }));
    case 'process.killed': {
      const { processId } = event.payload;
      return {
        ...cashier(processId, 'crashed'),
        customers: state.customers.map((c) => {
          if (c.cashierId !== processId || !isUnacknowledged(c)) return c;
          const { cashierId: _lost, ...rest } = c;
          return { ...rest, place: 'interrupted' };
        }),
      };
    }
    case 'process.exited': {
      const { processId, signal } = event.payload;
      return signal === null ? cashier(processId, 'closed') : state;
    }
    case 'queue.observed':
      return { ...state, sample: { ...event.payload, atMs: event.emittedAtMs } };
    case 'ledger.observed':
      return { ...state, ledger: event.payload.charges };
    default:
      return state;
  }
}
