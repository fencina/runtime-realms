# 3. Recorded execution as the source of truth

Status: accepted

## Decision

- Scenarios run against the real infrastructure that an episode is about, never a simulation of it.
  Lightweight explicit instrumentation emits typed events; OpenTelemetry would add infrastructure
  without adding educational detail.
- Traces are validated JSON files **committed to the repository**, so the site builds without Docker
  and a reviewer can see when a recording changes.
- Each trace records its scenario configuration, infrastructure versions, git revision and hashes of
  the lab source. The build rejects a trace whose hashes do not match.
- CI runs the scenarios again on the same infrastructure and checks invariants. It does not
  overwrite the published traces.

## Consequences

Any change to lab source, including comments, requires recording again. Hashes detect stale traces but
do not prove who produced them: provenance rests on review and on CI reproducing the behaviour.
