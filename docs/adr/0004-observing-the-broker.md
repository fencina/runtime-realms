# 4. Observing queue state

Status: accepted

## Context

Readers should see how many messages are ready and how many are unacknowledged, measured by the
broker. Experiments last one to three seconds. We compared these on RabbitMQ 4.4.2:

| Method                                                        | Result                                             |
| ------------------------------------------------------------- | -------------------------------------------------- |
| Management API, default queue endpoint                        | Over 2 s behind, even with a 250 ms stats interval |
| Management API with `disable_stats` and `enable_queue_totals` | Both counts, seen within about 40 ms of each event |
| Passive `queue.declare`                                       | Immediate, but has no unacknowledged count         |
| `rabbitmqctl list_queues`                                     | Both counts, but about 350 ms per call             |

## Decision

Sample the management API every 25 ms with statistics disabled and queue totals enabled. Record a
sample only when it differs from the previous one. No broker configuration is needed.

## Consequences

States shorter than the sampling interval can be missed. Samples are displayed with their time and are
never interpolated.
