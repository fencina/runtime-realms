import { preciseNow, type EmittedEvent } from '@runtime-realms/trace/recorder';
import { EVENTS, type LabEventType, type LabPayload } from '../../events.ts';

export interface EventDetails<T extends LabEventType> {
  payload: LabPayload<T>;
  /** The code that performs the operation: a file and the `#region` in it. */
  at?: `src/${string}.ts#${string}`;
  /** The message this event is about. */
  message?: string;
  /** Id of the event that caused this one, when it is known for certain. */
  cause?: string | undefined;
}

export type Emit = <T extends LabEventType>(type: T, details: EventDetails<T>) => string;

/**
 * Creates the function a process uses to describe what it is doing. It returns the event id, so that
 * later events can name their cause.
 */
export function createEmitter(actorId: string, send: (event: EmittedEvent) => void): Emit {
  let count = 0;
  return (type, { payload, at, message, cause }) => {
    const [file, anchor] = at?.split('#') ?? [];
    const id = `${actorId}:${++count}`;
    send({
      id,
      type,
      category: EVENTS[type].category,
      actorId,
      emittedAt: preciseNow(),
      ...(message !== undefined && { correlationId: message }),
      ...(cause !== undefined && { causationId: cause }),
      ...(file !== undefined && anchor !== undefined && { source: { file, anchor } }),
      payload: { ...payload },
    });
    return id;
  };
}

/** In a child process, sends events to the recorder over Node's IPC channel. */
export function sendToRecorder(event: EmittedEvent): void {
  if (!process.send) throw new Error('This process must be started by the lab runner');
  process.send(event);
}

/** Reads the settings that the lab runner passed to this child process. */
export function readSettings<T>(): T {
  return JSON.parse(process.argv[2] ?? 'null') as T;
}
