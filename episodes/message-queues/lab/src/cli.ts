import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TraceRecorder } from '@runtime-realms/trace/recorder';
import type { ExecutionTrace } from '@runtime-realms/trace/schema';
import { hashLab } from '@runtime-realms/trace/source';
import episode from '../../package.json' with { type: 'json' };
import { findProblems } from '../../verify.ts';
import { runScenario } from './run-scenario.ts';
import { SCENARIOS, type Scenario } from './scenarios.ts';

const LAB = join(import.meta.dirname, '..');
const TRACES = join(LAB, '../traces');
const git = (...args: string[]) => execFileSync('git', args, { cwd: LAB, encoding: 'utf8' }).trim();

async function toTrace(
  scenarioId: string,
  scenario: Scenario,
  recorder: TraceRecorder,
): Promise<ExecutionTrace> {
  const port = process.env['LAB_MANAGEMENT_PORT'] ?? '15672';
  const response = await fetch(`http://127.0.0.1:${port}/api/overview`, {
    headers: { authorization: `Basic ${btoa('lab:lab')}` },
  });
  const broker = (await response.json()) as { rabbitmq_version: string; erlang_version: string };
  const compose = await readFile(join(LAB, 'docker-compose.yml'), 'utf8');

  return recorder.finish({
    episodeId: 'message-queues',
    scenarioId,
    metadata: {
      sourceRevision: git('log', '-1', '--format=%H', '--', '.'),
      sourceHashes: await hashLab(LAB),
      infrastructure: {
        rabbitmq: broker.rabbitmq_version,
        erlang: broker.erlang_version,
        image: /image: (\S+)/.exec(compose)?.[1] ?? 'unknown',
        node: process.versions.node,
        amqplib: episode.dependencies.amqplib,
      },
      configuration: { ...scenario },
    },
  });
}

function print(trace: ExecutionTrace): void {
  for (const event of trace.events) {
    const time = event.emittedAtMs.toFixed(1).padStart(8);
    const payload = Object.keys(event.payload).length > 0 ? JSON.stringify(event.payload) : '';
    const columns = [event.actorId.padEnd(10), event.type.padEnd(29), event.correlationId ?? ''];
    console.log(`${time} ms  ${columns.join(' ')} ${payload}`);
  }
}

const [command, target] = process.argv.slice(2);
const ids = target === '--all' ? Object.keys(SCENARIOS) : [target ?? ''];

if ((command !== 'run' && command !== 'record') || ids.some((id) => !(id in SCENARIOS))) {
  console.error('Usage: pnpm lab:run <scenario> | pnpm lab:record <scenario | --all>');
  console.error(`Scenarios: ${Object.keys(SCENARIOS).join(', ')}`);
  process.exit(1);
}
if (command === 'record' && git('status', '--porcelain', '--', '.') !== '') {
  console.error(
    'Commit the lab first: a published trace must point to the source that produced it.',
  );
  process.exit(1);
}

for (const id of ids) {
  const scenario = SCENARIOS[id] as Scenario;
  const trace = await toTrace(id, scenario, await runScenario(scenario));
  if (command === 'run') print(trace);

  const problems = findProblems(trace);
  if (problems.length > 0) throw new Error(`${id} broke an expectation:\n${problems.join('\n')}`);
  console.log(`${id}: ${trace.events.length} events, all expectations hold`);

  if (command === 'record') {
    // One event per line keeps the file compact and its diffs readable.
    const { events, ...envelope } = trace;
    const head = JSON.stringify(envelope, null, 2).slice(0, -2);
    const body = events.map((event) => `    ${JSON.stringify(event)}`).join(',\n');
    await writeFile(join(TRACES, `${id}.json`), `${head},\n  "events": [\n${body}\n  ]\n}\n`);
  }
}
