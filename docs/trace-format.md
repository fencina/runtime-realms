# Trace format

A trace is one JSON file holding a validated recording. The schema is in
`packages/trace/src/schema/index.ts`; the version is `schemaVersion`, and readers reject versions they
do not know.

## Envelope

| Field                     | Meaning                                                             |
| ------------------------- | ------------------------------------------------------------------- |
| `origin`                  | `real`, or `synthetic` for test fixtures, which are never published |
| `episodeId`, `scenarioId` | What was run                                                        |
| `metadata.sourceRevision` | Commit containing the lab source                                    |
| `metadata.sourceHashes`   | SHA-256 of each lab file, used to detect stale traces               |
| `metadata.infrastructure` | Broker, client and runtime versions                                 |
| `metadata.configuration`  | The scenario's full configuration                                   |

## Events

| Field                         | Meaning                                                                 |
| ----------------------------- | ----------------------------------------------------------------------- |
| `id`                          | `<actor>:<n>`, assigned by the process that emitted it                  |
| `sequence`                    | Order in which the recorder **received** events                         |
| `emittedAtMs`, `recordedAtMs` | Emitter's and recorder's clocks, relative to the recording's start      |
| `type`, `payload`             | Defined per episode, for example in `episodes/message-queues/events.ts` |
| `category`                    | What kind of knowledge the event is                                     |
| `correlationId`               | The message concerned                                                   |
| `causationId`                 | An event known to have caused this one                                  |
| `source`                      | File and `#region` that performed the operation                         |

## Reading order correctly

Events come from several processes. `sequence` is one consistent story of what the recorder saw, not
the broker's internal order. Only `causationId`, and the order of events from the same actor, express
real precedence.

Causes cross the broker honestly: the producer puts its event id in the `x-cause` message header, and
the consumer copies it from the delivery.

## Categories

- `application-action`: our code did something. `message.ack.sent` means only that the ack was sent.
- `broker-confirmation`: the broker replied that it accepted something.
- `broker-delivery`: the broker handed over a message.
- `processing-result`: our code finished work.
- `observation`: a sample of state, true at the moment it was taken.
- `process-lifecycle`: a process started, was killed or exited.

## Source regions

Wrap the relevant lines in `// #region some-anchor` and `// #endregion`, and pass the anchor when
emitting the event. Markers are removed before the code is displayed.
