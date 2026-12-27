import { readFileSync } from 'node:fs';
import { resolveSteps } from '@runtime-realms/trace/replay';
import { parseTrace } from '@runtime-realms/trace/schema';
import { readAnchors } from '@runtime-realms/trace/source';
import { describe, expect, it } from 'vitest';
import { en } from '../locales/en.ts';
import { SCENARIOS } from '../lab/src/scenarios.ts';
import { EXPERIMENTS } from '../story/experiments.ts';
import { fillIn, findFacts } from '../story/facts.ts';
import { parseLabEvents } from '../verify.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

it('tells a story for every scenario of the lab', () => {
  expect(EXPERIMENTS.map(({ id }) => id)).toEqual(Object.keys(SCENARIOS));
  expect(Object.keys(en.experiments)).toEqual(EXPERIMENTS.map(({ id }) => id));
});

describe.each(EXPERIMENTS)('the story of $id', ({ id, steps }) => {
  const trace = parseTrace(JSON.parse(read(`../traces/${id}.json`)));
  const facts = findFacts(parseLabEvents(trace.events));
  const texts = en.experiments[id]?.steps ?? {};

  it('has steps that move forward and together cover the whole recording', () => {
    const ranges = resolveSteps(trace.events, steps);
    for (const { from, to } of ranges) expect(to).toBeGreaterThan(from);
    expect(ranges.at(-1)?.to).toBe(trace.events.length);
  });

  it('has a text for every step, quoting only facts that the recording holds', () => {
    expect(Object.keys(texts)).toEqual(steps.map((step) => step.id));
    const actors = new Set(trace.events.flatMap((e) => [e.actorId, e.correlationId]));
    for (const { paragraphs, line } of Object.values(texts)) {
      for (const paragraph of paragraphs) expect(fillIn(paragraph, facts)).not.toMatch(/[{}]|NaN/);
      if (line) expect(actors).toContain(fillIn(line.speaker, facts));
    }
  });

  it('points to code that exists', () => {
    for (const { source } of steps) {
      expect(readAnchors(read(`../lab/${source.file}`)).anchors).toHaveProperty(source.anchor);
    }
  });
});

describe('claims in the text about particular recordings', () => {
  const factsOf = (id: string) =>
    findFacts(parseLabEvents(parseTrace(JSON.parse(read(`../traces/${id}.json`))).events));

  it('prefetch 1 finished the same work sooner than prefetch 5', () => {
    expect(Number(factsOf('prefetch-1')['seconds'])).toBeLessThan(
      Number(factsOf('prefetch-5')['seconds']),
    );
  });

  it('the first customer was overtaken when three stalls shared the line', () => {
    expect(factsOf('competing-consumers')['firstCustomerFinished']).toBeGreaterThan(1);
  });

  it('the crash cost exactly one extra charge', () => {
    const { customers, totalCharges } = factsOf('consumer-failure');
    expect(totalCharges).toBe(Number(customers) + 1);
  });
});

it('refuses a fact that the recording does not have', () => {
  expect(fillIn('{a} of {b}', { a: 1, b: 2 })).toBe('1 of 2');
  expect(() => fillIn('{missing}', {})).toThrow('missing');
});
