import type { LabEvent } from '@runtime-realms/episode-message-queues/verify.ts';
import { useEffect, useRef } from 'react';
import type { UiText } from '../i18n/ui.ts';

export function EventConsole({
  events,
  cursor,
  onSelect,
  ui,
}: {
  events: LabEvent[];
  cursor: number;
  onSelect: (sequence: number) => void;
  ui: UiText;
}) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    // Scroll only this panel; scrollIntoView would also move the page.
    const item = list.current?.querySelector<HTMLElement>('[aria-current=true]');
    if (!item || !list.current) return;
    list.current.scrollTop = item.offsetTop + item.offsetHeight - list.current.clientHeight + 8;
  }, [cursor]);

  return (
    <section className="panel" aria-labelledby="events-heading">
      <h3 id="events-heading">{ui.events}</h3>
      <p className="note">{ui.eventsNote}</p>
      {cursor === 0 && <p>{ui.noEvents}</p>}
      <ol className="scroll events" ref={list}>
        {events.slice(0, cursor).map((event) => {
          const current = event.sequence === cursor;
          return (
            <li key={event.id} aria-current={current}>
              <button
                type="button"
                onClick={() => onSelect(event.sequence)}
                title={ui.goToEvent}
                data-category={event.category}
              >
                <span className="time">{event.emittedAtMs.toFixed(1)} ms</span>
                <span className="actor">{event.actorId}</span>
                <span className="type">
                  {event.type} {event.correlationId}
                </span>
                <span className="category">{ui.categories[event.category]}</span>
              </button>
              {current && Object.keys(event.payload).length > 0 && (
                <pre aria-label={ui.details}>{JSON.stringify(event.payload, null, 1)}</pre>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
