import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { EXPERIMENTS } from '@runtime-realms/episode-message-queues/story/experiments.ts';
import { findProblems } from '@runtime-realms/episode-message-queues/verify.ts';
import { resolveSteps } from '@runtime-realms/trace/replay';
import { parseTrace, type ExecutionTrace } from '@runtime-realms/trace/schema';
import {
  findStaleFiles,
  hashLab,
  readAnchors,
  type SourceRange,
} from '@runtime-realms/trace/source';
import { codeToTokensBase } from 'shiki';

// Runs at build time only. Astro bundles this file, so paths start from the app's directory.
const EPISODE = join(process.cwd(), '../../episodes/message-queues');

/** Loads a recording, and stops the build if publishing it would be misleading. */
export async function loadTrace(scenarioId: string): Promise<ExecutionTrace> {
  const file = join(EPISODE, 'traces', `${scenarioId}.json`);
  const trace = parseTrace(JSON.parse(await readFile(file, 'utf8')));
  if (trace.origin !== 'real') throw new Error(`${scenarioId}: only real recordings are published`);

  const stale = findStaleFiles(trace, await hashLab(join(EPISODE, 'lab')));
  if (stale.length > 0) {
    throw new Error(
      `${scenarioId} is stale: ${stale.join(', ')} changed. Run pnpm lab:record --all`,
    );
  }
  const problems = findProblems(trace);
  if (problems.length > 0) throw new Error(`${scenarioId}: ${problems.join('; ')}`);

  const experiment = EXPERIMENTS.find(({ id }) => id === scenarioId);
  if (!experiment) throw new Error(`${scenarioId} has no story`);
  resolveSteps(trace.events, experiment.steps);
  return trace;
}

export interface SourceFile {
  path: string;
  /** For each line, its syntax-highlighted pieces as `[text, color]`. */
  lines: [text: string, color: string][][];
  anchors: Record<string, SourceRange>;
}

/** The lab files readers can open, starting with the ones the article is about. */
const FILES = [
  'src/producer.ts',
  'src/consumer.ts',
  'src/topology.ts',
  'src/connection.ts',
  'src/customer.ts',
  'src/scenarios.ts',
  'src/run-scenario.ts',
  'src/broker-observer.ts',
  'src/instrumentation.ts',
  'docker-compose.yml',
];

/** Reads and highlights the code that produced the recordings. */
export function loadSources(): Promise<SourceFile[]> {
  return Promise.all(
    FILES.map(async (path) => {
      const { code, anchors } = readAnchors(
        await readFile(join(EPISODE, 'lab', path), 'utf8'),
        path,
      );
      const tokens = await codeToTokensBase(code.trimEnd(), {
        lang: path.endsWith('.yml') ? 'yaml' : 'typescript',
        theme: 'github-dark-default',
      });
      const lines = tokens.map((line) =>
        line.map(({ content, color }): [string, string] => [content, color ?? '#e6edf3']),
      );
      return { path, lines, anchors };
    }),
  );
}
