import {
  isUnacknowledged,
  type CashierState,
  type CustomerState,
  type ShopState,
} from '@runtime-realms/episode-message-queues/story/shop-state.ts';

/** The stage uses its own coordinates, scaled to fit the page. Positions are where feet touch. */
export const STAGE = { width: 320, height: 180 };

export interface Point {
  x: number;
  y: number;
}
export interface Placed<T> extends Point {
  actor: T;
}
export interface PlacedCashier extends Placed<CashierState> {
  /** One place per message the cashier may hold unacknowledged. */
  slots: Point[];
}

const GATE = { x: 11, y: 122, spacing: 22 };
const LINE = { x: 142, y: 122, perRow: 7, spacing: 19, rowHeight: 23 };
const STALL_X = 262;
const SLOT = { x: 226, spacing: 16 };
const ROWS: Record<number, number[]> = { 1: [122], 2: [98, 158], 3: [86, 129, 172] };

/** Decides where everyone stands. Positions follow from the state alone, never from history. */
export function layOutShop({ cashiers, customers }: ShopState): {
  cashiers: PlacedCashier[];
  customers: Placed<CustomerState>[];
} {
  const rowOf = (id: string | undefined) => {
    const index = cashiers.findIndex((cashier) => cashier.id === id);
    return ROWS[cashiers.length]?.[index] ?? LINE.y;
  };
  const slot = (index: number, cashierId: string | undefined): Point => ({
    x: SLOT.x - index * SLOT.spacing,
    y: rowOf(cashierId),
  });

  const arriving = customers.filter((c) => c.place === 'arriving');
  // Interrupted customers go back near the front: the broker requeues to the original position.
  const line = customers.filter((c) => c.place === 'line' || c.place === 'interrupted');
  // The customer being served stands at the counter, and the others the cashier holds behind.
  const heldBy = (id: string | undefined) =>
    customers
      .filter((c) => c.cashierId === id && isUnacknowledged(c))
      .sort((a, b) => Number(a.place === 'held') - Number(b.place === 'held'));

  const placeOf = (customer: CustomerState): Point => {
    switch (customer.place) {
      case 'arriving':
        return { x: GATE.x, y: GATE.y + arriving.indexOf(customer) * GATE.spacing };
      case 'line':
      case 'interrupted':
        return inLine(line.indexOf(customer));
      case 'held':
      case 'checkout':
      case 'paid':
        return slot(heldBy(customer.cashierId).indexOf(customer), customer.cashierId);
      case 'done':
        return { x: STAGE.width + 20, y: rowOf(customer.cashierId) };
    }
  };

  return {
    cashiers: cashiers.map((actor) => ({
      actor,
      x: STALL_X,
      y: rowOf(actor.id),
      slots: Array.from({ length: actor.prefetch }, (_, index) => slot(index, actor.id)),
    })),
    customers: customers.map((actor) => ({ actor, ...placeOf(actor) })),
  };
}

/** A long line turns back on itself, so that neighbours in the queue stay neighbours on screen. */
function inLine(index: number): Point {
  const row = Math.floor(index / LINE.perRow);
  const column = index % LINE.perRow;
  const fromFront = row % 2 === 0 ? column : LINE.perRow - 1 - column;
  return { x: LINE.x - fromFront * LINE.spacing, y: LINE.y + row * LINE.rowHeight };
}
