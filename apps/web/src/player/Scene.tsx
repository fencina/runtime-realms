import type { ShopState } from '@runtime-realms/episode-message-queues/story/shop-state.ts';
import type { CSSProperties } from 'react';
import { layOutShop } from './scene-layout.ts';

const at = (x: number, y: number) => ({ '--x': x, '--y': y }) as CSSProperties;

/** Movement is a CSS transition between positions, so any change of state animates by itself. */
export function Scene({ state }: { state: ShopState }) {
  const { cashiers, customers } = layOutShop(state);
  return (
    <div className="stage" aria-hidden="true">
      {cashiers.map(({ actor, x, y }) => (
        <div key={actor.id} className="actor cashier" data-status={actor.status} style={at(x, y)} />
      ))}
      {customers.map(({ actor, x, y }) => (
        <div
          key={actor.id}
          className="actor customer"
          data-testid={actor.id}
          data-place={actor.place}
          style={at(x, y)}
        >
          {actor.items}
        </div>
      ))}
    </div>
  );
}
