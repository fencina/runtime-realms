import type { EpisodeText } from '@runtime-realms/episode-message-queues/locales/text.ts';
import {
  EXPERIMENTS,
  type Experiment,
} from '@runtime-realms/episode-message-queues/story/experiments.ts';
import { fillIn, findFacts } from '@runtime-realms/episode-message-queues/story/facts.ts';
import { EMPTY_SHOP, reduceShop } from '@runtime-realms/episode-message-queues/story/shop-state.ts';
import { parseLabEvents } from '@runtime-realms/episode-message-queues/verify.ts';
import { createReplay, resolveSteps } from '@runtime-realms/trace/replay';
import { parseTrace, type ExecutionTrace } from '@runtime-realms/trace/schema';
import { useEffect, useMemo, useReducer, useState } from 'react';
import { roleOf } from '../art/cast.ts';
import { RichText } from '../components/RichText.tsx';
import type { SourceFile } from '../data/episode.ts';
import type { UiText } from '../i18n/ui.ts';
import { CodeInspector } from './CodeInspector.tsx';
import { EventConsole } from './EventConsole.tsx';
import { paceOf } from './pace.ts';
import { createPlaybackReducer } from './playback.ts';
import { Scene } from './Scene.tsx';
import { StateInspector } from './StateInspector.tsx';

interface Words {
  ui: UiText;
  text: EpisodeText['experiments'];
  locale: string;
}

const REPOSITORY = 'https://github.com/fencina/runtime-realms';

async function load(path: string): Promise<unknown> {
  const response = await fetch(`/data/message-queues/${path}.json`);
  if (!response.ok) throw new Error(`Could not load ${path}: ${response.status}`);
  return response.json();
}

type Loaded<T> = { key: string; value: T } | { key: string; error: unknown };

/** Loads data for a key. While a new key loads, the data of the old one is not returned. */
function useLoaded<T>(key: string, parse: (data: unknown) => T): { value?: T; failed: boolean } {
  const [loaded, setLoaded] = useState<Loaded<T>>();
  useEffect(() => {
    let wanted = true;
    load(key)
      .then((data) => wanted && setLoaded({ key, value: parse(data) }))
      .catch((error: unknown) => {
        console.error(error);
        if (wanted) setLoaded({ key, error });
      });
    return () => {
      wanted = false;
    };
  }, [key, parse]);
  if (loaded?.key !== key) return { failed: false };
  return 'value' in loaded ? { value: loaded.value, failed: false } : { failed: true };
}

const parseSources = (data: unknown) => data as SourceFile[];

export function Player({ ui, text, locale }: Words) {
  const [experiment, setExperiment] = useState(EXPERIMENTS[0] as Experiment);
  const trace = useLoaded(experiment.id, parseTrace);
  const files = useLoaded('sources', parseSources);

  return (
    <div className="player">
      <fieldset className="experiments">
        <legend>{ui.chooseExperiment}</legend>
        {EXPERIMENTS.map((option) => (
          <label key={option.id}>
            <input
              type="radio"
              name="experiment"
              checked={option === experiment}
              onChange={() => setExperiment(option)}
            />
            <span>{text[option.id]?.name}</span>
          </label>
        ))}
      </fieldset>
      <h2 className="question">{text[experiment.id]?.question}</h2>
      {trace.failed || files.failed ? (
        <p role="alert">{ui.failed}</p>
      ) : trace.value && files.value ? (
        // The key gives every experiment a fresh player, so no state leaks between recordings.
        <Stage
          key={experiment.id}
          experiment={experiment}
          trace={trace.value}
          files={files.value}
          {...{ ui, text, locale }}
        />
      ) : (
        <p role="status">{ui.loading}</p>
      )}
    </div>
  );
}

function Stage({
  experiment,
  trace,
  files,
  ui,
  text,
  locale,
}: Words & { experiment: Experiment; trace: ExecutionTrace; files: SourceFile[] }) {
  const { events, facts, replay, ranges, reducer } = useMemo(() => {
    const events = parseLabEvents(trace.events);
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ranges = resolveSteps(trace.events, experiment.steps);
    return {
      events,
      facts: findFacts(events),
      replay: createReplay(events, EMPTY_SHOP, reduceShop),
      ranges,
      reducer: createPlaybackReducer(ranges, animate),
    };
  }, [experiment, trace]);
  const [{ step, cursor, playing }, dispatch] = useReducer(reducer, undefined, () =>
    reducer({ step: 0, cursor: 0, playing: false }, { type: 'restart' }),
  );
  const current = events[cursor - 1];

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => dispatch({ type: 'tick' }), paceOf(current));
    return () => clearTimeout(timer);
  }, [playing, current]);

  const state = replay.stateAt(cursor);
  const { id, source } = experiment.steps[step] ?? {};
  const words = text[experiment.id]?.steps[id ?? ''];
  const finished = cursor === ranges[step]?.to;
  const total = experiment.steps.length;
  const { metadata } = trace;

  return (
    <>
      <section className="story" aria-label={ui.scene}>
        <Scene state={state} />
        {words?.line && (
          <Dialogue ui={ui} speaker={fillIn(words.line.speaker, facts)} line={words.line.text} />
        )}
        <div className="controls">
          <button
            type="button"
            onClick={() => dispatch({ type: 'previous' })}
            disabled={step === 0}
          >
            {ui.previous}
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => dispatch({ type: 'next' })}
            disabled={step === total - 1 && finished}
          >
            {ui.next}
          </button>
          <button type="button" onClick={() => dispatch({ type: 'toggle' })}>
            {playing ? ui.pause : finished ? ui.replayStep : ui.play}
          </button>
          <button type="button" onClick={() => dispatch({ type: 'restart' })}>
            {ui.restart}
          </button>
        </div>
        <ol className="progress" aria-label={ui.steps}>
          {experiment.steps.map((option, index) => (
            <li key={option.id}>
              <button
                type="button"
                aria-current={index === step ? 'step' : undefined}
                data-done={index < step ? '' : undefined}
                aria-label={`${index + 1}. ${text[experiment.id]?.steps[option.id]?.title}`}
                onClick={() => dispatch({ type: 'go-to-step', step: index })}
              />
            </li>
          ))}
        </ol>
        <div className="narrative" aria-live="polite">
          <p className="note">{fillIn(ui.step, { current: step + 1, total })}</p>
          <h3>{words?.title}</h3>
          {words?.paragraphs.map((paragraph) => (
            <p key={paragraph}>
              <RichText text={fillIn(paragraph, facts)} />
            </p>
          ))}
        </div>
      </section>
      <CodeInspector files={files} reference={finished ? source : current?.source} ui={ui} />
      <EventConsole
        events={events}
        cursor={cursor}
        onSelect={(sequence) => dispatch({ type: 'go-to-event', sequence })}
        ui={ui}
      />
      <StateInspector state={state} ui={ui} />
      <p className="provenance note">
        <strong>{ui.recorded}.</strong>{' '}
        {fillIn(ui.recordedOn, {
          date: new Date(metadata.recordedAt).toLocaleDateString(locale, { dateStyle: 'long' }),
          version: metadata.infrastructure['rabbitmq'] ?? '',
        })}
        .{' '}
        <a href={`${REPOSITORY}/tree/${metadata.sourceRevision}/episodes/message-queues/lab`}>
          {ui.sourceOnGitHub}
        </a>
      </p>
    </>
  );
}

function Dialogue({ ui, speaker, line }: { ui: UiText; speaker: string; line: string }) {
  const role = roleOf(speaker);
  return (
    <p className="dialogue">
      <strong>{role ? ui.roles[role] : speaker}</strong> <span>{line}</span>
    </p>
  );
}
