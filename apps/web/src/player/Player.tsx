import {
  EXPERIMENTS,
  type Experiment,
} from '@runtime-realms/episode-message-queues/story/experiments.ts';
import {
  EMPTY_SHOP,
  isUnacknowledged,
  reduceShop,
} from '@runtime-realms/episode-message-queues/story/shop-state.ts';
import { parseLabEvents } from '@runtime-realms/episode-message-queues/verify.ts';
import { createReplay, resolveSteps } from '@runtime-realms/trace/replay';
import { parseTrace, type ExecutionTrace } from '@runtime-realms/trace/schema';
import { useEffect, useMemo, useReducer, useState } from 'react';
import type { SourceFile } from '../data/episode.ts';
import { CodeInspector } from './CodeInspector.tsx';
import { Scene } from './Scene.tsx';
import { createPlaybackReducer } from './playback.ts';

const TICK_MS = 500;

async function load(path: string): Promise<unknown> {
  const response = await fetch(`/data/message-queues/${path}.json`);
  if (!response.ok) throw new Error(`Could not load ${path}: ${response.status}`);
  return response.json();
}

export function Player() {
  const [data, setData] = useState<{ trace: ExecutionTrace; files: SourceFile[] }>();
  const [error, setError] = useState<string>();
  const experiment = EXPERIMENTS[0] as Experiment;

  useEffect(() => {
    Promise.all([load(experiment.id), load('sources')])
      .then(([trace, files]) => setData({ trace: parseTrace(trace), files: files as SourceFile[] }))
      .catch((reason: unknown) => setError(String(reason)));
  }, [experiment]);

  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p>Loading the recording…</p>;
  return <Stage experiment={experiment} {...data} />;
}

function Stage({
  experiment,
  trace,
  files,
}: {
  experiment: Experiment;
  trace: ExecutionTrace;
  files: SourceFile[];
}) {
  const { events, replay, reducer } = useMemo(() => {
    const events = parseLabEvents(trace.events);
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    return {
      events,
      replay: createReplay(events, EMPTY_SHOP, reduceShop),
      reducer: createPlaybackReducer(resolveSteps(trace.events, experiment.steps), animate),
    };
  }, [experiment, trace]);
  const [{ step, cursor, playing }, dispatch] = useReducer(reducer, undefined, () =>
    reducer({ step: 0, cursor: 0, playing: false }, { type: 'restart' }),
  );

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => dispatch({ type: 'tick' }), TICK_MS);
    return () => clearTimeout(timer);
  }, [playing, cursor]);

  const state = replay.stateAt(cursor);
  const current = events[cursor - 1];

  return (
    <div className="player">
      <Scene state={state} />
      <div className="controls">
        <button onClick={() => dispatch({ type: 'previous' })} disabled={step === 0}>
          Previous
        </button>
        <button onClick={() => dispatch({ type: 'next' })}>Next</button>
        <button onClick={() => dispatch({ type: 'restart' })}>Restart</button>
        <output>
          {step + 1}/{experiment.steps.length} {experiment.steps[step]?.id}
        </output>
      </div>
      <CodeInspector files={files} reference={current?.source} />
      <section className="panel" aria-label="Events">
        <ol className="scroll">
          {events.slice(0, cursor).map((event) => (
            <li key={event.id} aria-current={event === current}>
              {event.emittedAtMs.toFixed(1)} ms {event.actorId} {event.type} {event.correlationId}
            </li>
          ))}
        </ol>
      </section>
      <section className="panel" aria-label="State">
        <p data-testid="observed">
          Observed from broker: {state.sample?.ready ?? '–'} ready,{' '}
          {state.sample?.unacknowledged ?? '–'} unacknowledged
        </p>
        <p data-testid="derived">
          Derived from events: {state.customers.filter((c) => c.place === 'line').length} waiting,{' '}
          {state.customers.filter(isUnacknowledged).length} unacknowledged
        </p>
      </section>
    </div>
  );
}
