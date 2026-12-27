import type {
  CashierState,
  CustomerState,
  ShopState,
} from '@runtime-realms/episode-message-queues/story/shop-state.ts';

/** The stage uses its own coordinates, scaled to fit the page. */
export const STAGE = { width: 320, height: 180 };

export interface Placed<T> {
  actor: T;
  x: number;
  y: number;
}

const LINE = { x: 150, y: 118, spacing: 20 };
const COUNTER_X = 232;

/** Decides where everyone stands. Positions follow from the state alone, never from history. */
export function layOutShop({ cashiers, customers }: ShopState): {
  cashiers: Placed<CashierState>[];
  customers: Placed<CustomerState>[];
} {
  const rowOf = (id: string | undefined) => {
    const index = cashiers.findIndex((cashier) => cashier.id === id);
    return STAGE.height * ((index + 1) / (cashiers.length + 1)) + 14;
  };
  // Interrupted customers go back near the front: the broker requeues to the original position.
  const line = customers.filter((c) => c.place === 'line' || c.place === 'interrupted');

  return {
    cashiers: cashiers.map((actor) => ({ actor, x: COUNTER_X + 40, y: rowOf(actor.id) })),
    customers: customers.map((actor) => {
      switch (actor.place) {
        case 'arriving':
          return { actor, x: 14, y: LINE.y };
        case 'line':
        case 'interrupted':
          return { actor, x: LINE.x - line.indexOf(actor) * LINE.spacing, y: LINE.y };
        case 'held': {
          const held = customers.filter(
            (c) => c.place === 'held' && c.cashierId === actor.cashierId,
          );
          return { actor, x: COUNTER_X - 20 - held.indexOf(actor) * 12, y: rowOf(actor.cashierId) };
        }
        case 'checkout':
        case 'paid':
          return { actor, x: COUNTER_X, y: rowOf(actor.cashierId) };
        case 'done':
          return { actor, x: STAGE.width + 20, y: rowOf(actor.cashierId) };
      }
    }),
  };
}
