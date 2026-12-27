# Architecture

## Data flow

```text
Authoring / CI                              Visitor's browser

RabbitMQ (Docker)                           Execution trace (static JSON)
   |                                           |
Producer and consumer processes             Replay engine (pure fold)
   | events over IPC                           |
Recorder --> validated trace --> site build    +--> scene
                                               +--> code inspector
                                               +--> event console
                                               +--> state inspector
```

A visitor never connects to a broker. The site is static.

## Modules

| Path                    | Responsibility                                                   | Must not                                |
| ----------------------- | ---------------------------------------------------------------- | --------------------------------------- |
| `packages/trace`        | Trace schema, recorder (Node only), replay engine (browser-safe) | Know about any specific episode's story |
| `episodes/<id>/lab`     | Real implementation, scenarios, instrumentation, Docker          | Know about the UI                       |
| `episodes/<id>/traces`  | Published recordings                                             | Be edited by hand                       |
| `episodes/<id>/story`   | Steps, state derivation, facts quoted by the text                | State outcomes absent from a trace      |
| `episodes/<id>/locales` | The words of the episode, one file per language                  | Hard-code values that vary between runs |
| `apps/web`              | Pages, player, inspectors, scene rendering                       | Import lab or recorder code             |

ESLint enforces the last boundary.

## Rules that keep recordings honest

1. **Observed and derived are separate.** Broker samples are shown as samples, with their time. Values
   computed from application events are labelled as derived.
2. **Recorder order is not causal order.** `sequence` is the order in which the recorder received
   events. Causal links are explicit.
3. **Sending is not confirming.** An `ack.sent` event says the client sent an ack, nothing more.
4. **Traces are tied to source.** Each trace stores content hashes of the lab. If the lab changes, the
   build fails until the scenarios are recorded again.

## Decisions

See [docs/adr](docs/adr).
