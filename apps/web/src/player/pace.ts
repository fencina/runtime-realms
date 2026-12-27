import type { ExecutionEvent } from '@runtime-realms/trace/schema';

/**
 * How long to stay on an event before the next one, in milliseconds. This is reading time, not the
 * recorded timing, which the event console shows.
 */
export function paceOf(event: Pick<ExecutionEvent, 'type' | 'category'> | undefined): number {
  if (event?.type === 'process.killed') return 1500;
  // Nobody walks on these, so the replay need not wait for them.
  if (event?.category === 'observation' || event?.category === 'process-lifecycle') return 200;
  return 500;
}
