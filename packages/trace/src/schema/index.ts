import { z } from 'zod';

export const TRACE_SCHEMA_VERSION = 1;

/** What kind of knowledge an event represents. The UI uses this to avoid overclaiming. */
export const eventCategorySchema = z.enum([
  /** Our own code did something, such as sending an acknowledgement. */
  'application-action',
  /** The broker told us it accepted something. */
  'broker-confirmation',
  /** The broker handed a message to a consumer. */
  'broker-delivery',
  /** Our own code finished, or failed, a piece of work. */
  'processing-result',
  /** A sample of state, taken by asking for it. */
  'observation',
  /** An operating system process started, was signalled or exited. */
  'process-lifecycle',
]);

export const sourceReferenceSchema = z.strictObject({
  file: z.string().min(1),
  anchor: z.string().regex(/^[a-z0-9-]+$/),
});

const milliseconds = z.number().finite();

export const executionEventSchema = z.strictObject({
  /** `<actor>:<n>`, assigned by the actor that emitted the event. */
  id: z.string().regex(/^[a-z0-9-]+:\d+$/),
  /** Position in the order the recorder received events. Not a causal or broker-internal order. */
  sequence: z.int().positive(),
  type: z.string().regex(/^[a-z]+(\.[a-z]+)+$/),
  category: eventCategorySchema,
  actorId: z.string().min(1),
  /** Emitter's clock, relative to the start of the recording. */
  emittedAtMs: milliseconds,
  /** Recorder's clock, relative to the start of the recording. */
  recordedAtMs: milliseconds.nonnegative(),
  /** The message or unit of work this event belongs to. */
  correlationId: z.string().min(1).optional(),
  /** Id of an event known to have caused this one. */
  causationId: z.string().min(1).optional(),
  source: sourceReferenceSchema.optional(),
  payload: z.record(z.string(), z.unknown()),
});

export const traceMetadataSchema = z.strictObject({
  recordedAt: z.iso.datetime(),
  /** Git commit containing the lab source that ran. */
  sourceRevision: z.string().min(1),
  /** SHA-256 of every lab file that shapes the execution, keyed by path within the lab. */
  sourceHashes: z.record(z.string(), z.string().regex(/^[a-f0-9]{64}$/)),
  infrastructure: z.record(z.string(), z.string()),
  configuration: z.record(z.string(), z.unknown()),
});

export const executionTraceSchema = z
  .strictObject({
    schemaVersion: z.literal(TRACE_SCHEMA_VERSION),
    /** `synthetic` is for test fixtures only and must never be published. */
    origin: z.enum(['real', 'synthetic']),
    traceId: z.string().min(1),
    episodeId: z.string().min(1),
    scenarioId: z.string().min(1),
    metadata: traceMetadataSchema,
    events: z.array(executionEventSchema).min(1),
  })
  .superRefine(({ events }, ctx) => {
    const seen = new Set<string>();
    const lastEmitted = new Map<string, number>();
    events.forEach((event, index) => {
      const fail = (message: string) =>
        ctx.addIssue({ code: 'custom', path: ['events', index], message });

      if (event.sequence !== index + 1) fail(`expected sequence ${index + 1}`);
      if (seen.has(event.id)) fail(`duplicate event id ${event.id}`);
      if (event.causationId !== undefined && !seen.has(event.causationId)) {
        fail(`cause ${event.causationId} was not recorded before its effect`);
      }
      if (event.emittedAtMs < (lastEmitted.get(event.actorId) ?? -Infinity)) {
        fail(`events of ${event.actorId} are out of order`);
      }
      seen.add(event.id);
      lastEmitted.set(event.actorId, event.emittedAtMs);
    });
  });

export type EventCategory = z.infer<typeof eventCategorySchema>;
export type SourceReference = z.infer<typeof sourceReferenceSchema>;
export type ExecutionEvent = z.infer<typeof executionEventSchema>;
export type ExecutionTrace = z.infer<typeof executionTraceSchema>;
export type TraceMetadata = z.infer<typeof traceMetadataSchema>;

export class TraceValidationError extends Error {
  override name = 'TraceValidationError';
}

/** Parses untrusted data into a trace, with a readable error. */
export function parseTrace(data: unknown): ExecutionTrace {
  const version = (data as { schemaVersion?: unknown } | null)?.schemaVersion;
  if (version !== TRACE_SCHEMA_VERSION) {
    throw new TraceValidationError(
      `Unsupported trace schema version ${String(version)}; expected ${TRACE_SCHEMA_VERSION}`,
    );
  }
  const result = executionTraceSchema.safeParse(data);
  if (!result.success) throw new TraceValidationError(z.prettifyError(result.error));
  return result.data;
}
