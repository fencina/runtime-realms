# Working in this repository

Instructions for any contributor, human or agent. Read [ARCHITECTURE.md](ARCHITECTURE.md) first.

## Never

- Simulate RabbitMQ, or any other infrastructure, in the browser or the replay engine.
- Hand-edit or invent a file in `episodes/*/traces`. Record it with the lab.
- Present a derived value as a broker measurement.
- State an outcome in the narrative that the trace does not support.
- Import lab or recorder code from `apps/web`.
- Add a paid service, a deployment or a secret.

## Conventions

- TypeScript runs directly on Node 26 through type stripping. Use erasable syntax only (no enums or
  parameter properties) and `.ts` extensions in relative imports.
- Validate external data, including traces, with Zod at the boundary.
- Synthetic test traces carry `origin: "synthetic"` and live in test folders.
- Integration tests assert invariants, not exact timings or consumer assignment.
- Code and technical docs are in English. Reader-facing text lives in locale files.
- Record significant decisions as a short ADR in `docs/adr`.

## Before opening a pull request

```bash
pnpm lint && pnpm typecheck && pnpm test
```

Use one branch per feature, small commits, and a PR description covering what changed, what was
verified, and known limitations. Merge with a merge commit: traces reference commit ids, which
squashing would orphan.
