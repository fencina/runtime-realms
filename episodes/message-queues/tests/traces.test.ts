import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseTrace } from '@runtime-realms/trace/schema';
import { findStaleFiles, hashLab, readAnchors } from '@runtime-realms/trace/source';
import { describe, expect, it } from 'vitest';
import { SCENARIOS } from '../lab/src/scenarios.ts';
import { findProblems } from '../verify.ts';
import { expectLesson } from './lessons.ts';

const EPISODE = join(import.meta.dirname, '..');
const files = await readdir(join(EPISODE, 'traces'));

it('there is one published trace for each scenario', () => {
  expect(files.sort()).toEqual(
    Object.keys(SCENARIOS)
      .map((id) => `${id}.json`)
      .sort(),
  );
});

describe.each(files)('published trace %s', async (file) => {
  const trace = parseTrace(JSON.parse(await readFile(join(EPISODE, 'traces', file), 'utf8')));

  it('is a real recording of the advertised configuration', () => {
    expect(trace.origin).toBe('real');
    expect(`${trace.scenarioId}.json`).toBe(file);
    expect(trace.metadata.configuration).toEqual(SCENARIOS[trace.scenarioId]);
    expect(trace.metadata.infrastructure).toMatchObject({
      rabbitmq: expect.stringMatching(/^4\./) as string,
      image: expect.stringContaining('@sha256:') as string,
    });
  });

  it('was produced by the current lab source', async () => {
    expect(findStaleFiles(trace, await hashLab(join(EPISODE, 'lab')))).toEqual([]);
  });

  it('is consistent with itself', () => {
    expect(findProblems(trace)).toEqual([]);
  });

  it('shows what the article says it shows', () => {
    expectLesson(trace);
  });

  it('refers to source regions that exist', async () => {
    for (const { source } of trace.events) {
      if (!source) continue;
      const text = await readFile(join(EPISODE, 'lab', source.file), 'utf8');
      expect(readAnchors(text, source.file).anchors).toHaveProperty([source.anchor]);
    }
  });
});
