import { parseTrace } from '@runtime-realms/trace/schema';
import { describe, expect, it } from 'vitest';
import { findProblems } from '../../verify.ts';
import { runScenario } from '../src/run-scenario.ts';
import { SCENARIOS } from '../src/scenarios.ts';

// These tests need the broker: run `pnpm lab:up` first. They assert what must always hold, not
// timings or which cashier served whom.
describe.each(Object.entries(SCENARIOS))('%s', (id, scenario) => {
  it('runs on a real broker and records a consistent trace', async () => {
    const recorder = await runScenario(scenario);
    const trace = recorder.finish({
      episodeId: 'message-queues',
      scenarioId: id,
      metadata: {
        sourceRevision: 'test',
        sourceHashes: {},
        infrastructure: {},
        configuration: { ...scenario },
      },
    });
    expect(parseTrace(JSON.parse(JSON.stringify(trace)))).toEqual(trace);
    expect(findProblems(trace)).toEqual([]);
  });
});
