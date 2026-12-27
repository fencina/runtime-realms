import type {
  CashierState,
  CustomerState,
  ShopState,
} from '@runtime-realms/episode-message-queues/story/shop-state.ts';
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ADVENTURER_CLASSES, SHOPKEEPERS } from '../art/cast.ts';
import { layOutShop, type Placed, type PlacedCashier, type Point } from './scene-layout.ts';

const STALL_COLORS = SHOPKEEPERS.length;
const SIGN = { coin: 0, alarm: 1, unconfirmed: 2, stars: 3 };
/** Matches the movement transition in scene.css. */
const WALK_MS = 450;

/** Picks an image from a sheet drawn by src/art. scene.css knows the size of each sheet. */
const frame = (sheet: string, column = 0, row = 0) =>
  ({
    backgroundImage: `url(/art/${sheet}.png)`,
    '--column': column,
    '--row': row,
  }) as CSSProperties;
const at = ({ x, y }: Point) => ({ '--x': x, '--y': y, zIndex: Math.round(y) }) as CSSProperties;

/**
 * Movement is a CSS transition between positions, so any change of state animates by itself.
 * Decorative: everything shown here is also in the page as text.
 */
export function Scene({ state }: { state: ShopState }) {
  const { cashiers, customers } = layOutShop(state);
  return (
    <div className="stage-frame">
      <div className="stage" aria-hidden="true" style={frame('square')}>
        {cashiers.map((cashier, index) => (
          <Stall
            key={cashier.actor.id}
            cashier={cashier}
            index={index}
            busy={customers.some(
              ({ actor }) => actor.place === 'checkout' && actor.cashierId === cashier.actor.id,
            )}
          />
        ))}
        {customers.map((customer, index) => (
          <Customer key={customer.actor.id} customer={customer} index={index} />
        ))}
      </div>
    </div>
  );
}

function Stall({
  cashier: { actor, slots, ...place },
  index,
  busy,
}: {
  cashier: PlacedCashier;
  index: number;
  busy: boolean;
}) {
  const colour = index % STALL_COLORS;
  const look: Record<CashierState['status'], number> = {
    open: colour,
    closed: STALL_COLORS,
    crashed: STALL_COLORS + 1,
  };
  return (
    <>
      {actor.status === 'open' &&
        slots.map((slot) => (
          <div
            key={slot.x}
            className="sprite slot"
            style={{ ...frame('slot'), ...at(slot), zIndex: 0 }}
          />
        ))}
      <div
        className="stall"
        data-testid={actor.id}
        data-status={actor.status}
        data-busy={busy ? '' : undefined}
        style={at(place)}
      >
        <div className="sprite awning" style={frame('stalls', look[actor.status])} />
        {actor.status !== 'closed' && (
          <div className="sprite monster" style={frame('monsters', 0, colour)} />
        )}
        {actor.status === 'crashed' && <Sign kind="stars" />}
        <div className="sprite counter" style={frame('counter')} />
      </div>
    </>
  );
}

function Customer({
  customer: { actor, x, y },
  index,
}: {
  customer: Placed<CustomerState>;
  index: number;
}) {
  return (
    <Walker x={x} y={y} id={actor.id} place={actor.place}>
      <div
        className="sprite adventurer"
        style={frame('adventurers', 0, index % ADVENTURER_CLASSES.length)}
      />
      <div
        className="sprite basket"
        style={frame('baskets', actor.items > 4 ? 2 : actor.items > 2 ? 1 : 0)}
      />
      <div className="signs">
        {actor.place === 'interrupted' && <Sign kind="alarm" />}
        {!actor.confirmed && <Sign kind="unconfirmed" />}
        {Array.from({ length: actor.charges }, (_, charge) => (
          <Sign key={charge} kind="coin" />
        ))}
      </div>
    </Walker>
  );
}

function Sign({ kind }: { kind: keyof typeof SIGN }) {
  return <div className="sprite sign" data-sign={kind} style={frame('signs', SIGN[kind])} />;
}

/** Moves its legs, and faces where it is going, for as long as the movement lasts. */
function Walker({
  x,
  y,
  id,
  place,
  children,
}: Point & { id: string; place: CustomerState['place']; children: ReactNode }) {
  const element = useRef<HTMLDivElement>(null);
  const previous = useRef<Point>(undefined);

  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = { x, y };
    const { dataset } = element.current ?? {};
    if (!dataset || (from?.x === x && from.y === y)) return;
    dataset['walking'] = from && x < from.x ? 'left' : 'right';
    const timer = setTimeout(() => delete dataset['walking'], WALK_MS);
    return () => clearTimeout(timer);
  }, [x, y]);

  return (
    <div
      ref={element}
      className="customer"
      data-testid={id}
      data-place={place}
      style={at({ x, y })}
    >
      {children}
    </div>
  );
}
