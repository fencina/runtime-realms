# Message queues lab

A real RabbitMQ broker with real producer and consumer processes. The recordings in `../traces` come
from this code. Run all commands from the repository root.

## Run it

```bash
pnpm install
pnpm lab:up                  # start RabbitMQ and wait until it is healthy
pnpm lab:run basic-queue     # run an experiment and print what happened
pnpm test:integration        # run every experiment and check its guarantees
pnpm lab:down                # stop RabbitMQ and delete its data
```

RabbitMQ's management UI is at <http://127.0.0.1:15672> (user `lab`, password `lab`).

Run one experiment at a time: they share a queue, which each run deletes before and after.

## Record a trace

```bash
pnpm lab:record basic-queue  # or --all
```

Recording refuses to run while the lab has uncommitted changes, because a trace names the commit that
produced it. It also refuses to write a trace that breaks one of the expectations in `../verify.ts`.
Any change to `src/` or `docker-compose.yml` makes the published traces stale, and the tests fail
until they are recorded again.

## How it works

- `src/run-scenario.ts` starts one process per producer and consumer, and records what they report.
- `src/producer.ts` and `src/consumer.ts` are the example code readers see in the article.
- `src/broker-observer.ts` samples ready and unacknowledged counts from the management API every 25 ms
  and reports changes. Shorter-lived states can be missed.
- `src/scenarios.ts` holds the configuration of each experiment. Edit it to try your own numbers.

## What may vary between runs

Timings vary, and so does the interleaving of events from different processes. The guarantees checked
on every run are in `../verify.ts`: for example, every message is confirmed once, no consumer holds
more than its prefetch, and the queue ends empty.

## Not production settings

The lab uses a fixed local password, plain-text connections on loopback, and one broker node. In
production, also consider TLS, a user with minimal permissions, a replicated quorum queue, a
dead-letter exchange with a delivery limit, reconnection logic, and idempotent consumers.

## Troubleshooting

| Symptom                             | Try                                                                                |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| `No broker on port 5672`            | `pnpm lab:up`, and check that Docker is running                                    |
| Port already in use                 | Set `LAB_AMQP_PORT` and `LAB_MANAGEMENT_PORT` for `lab:up` and every other command |
| `Subscription cancelled`            | Another run deleted the queue. Run one at a time                                   |
| Login refused after editing Compose | `pnpm lab:down`, then `pnpm lab:up`                                                |
