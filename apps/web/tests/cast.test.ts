import { expect, it } from 'vitest';
import { roleOf } from '../src/art/cast.ts';
import { paceOf } from '../src/player/pace.ts';

it('gives every customer and cashier a part to play', () => {
  expect(roleOf('customer-1')).toBe('knight');
  expect(roleOf('customer-10')).toBe('beastmaster');
  expect(roleOf('customer-11')).toBe('knight');
  expect(roleOf('cashier-3')).toBe('mimic');
  expect(roleOf('producer')).toBeUndefined();
});

it('lingers on a crash and hurries past events on which nobody moves', () => {
  const pace = (type: string, category: 'observation' | 'process-lifecycle' | 'broker-delivery') =>
    paceOf({ type, category });
  const usual = pace('message.delivered', 'broker-delivery');
  expect(pace('queue.observed', 'observation')).toBeLessThan(usual);
  expect(pace('process.killed', 'process-lifecycle')).toBeGreaterThan(usual);
});
