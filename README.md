# Runtime Realms

Software engineering concepts told as animated 16-bit-style stories, driven by **recordings of real
infrastructure runs**. Nothing in the browser simulates the technology being explained.

The first episode covers message queues with RabbitMQ.

## Requirements

- Node.js 26 (see `.nvmrc`) and pnpm 12
- Docker with Compose, only to run or re-record the lab

## Commands

```bash
pnpm install
pnpm lint         # ESLint and Prettier
pnpm typecheck
pnpm test         # unit tests, no Docker needed
pnpm dev          # run the site locally
pnpm build        # production build, fails if a recording is stale
pnpm exec playwright install   # once, before the browser tests
pnpm test:e2e     # browser tests against the production build
```

## Documentation

- [PRODUCT.md](PRODUCT.md): vision, audience, scope
- [ARCHITECTURE.md](ARCHITECTURE.md): modules, boundaries, data flow
- [ROADMAP.md](ROADMAP.md): milestones and status
- [AGENTS.md](AGENTS.md): working conventions for people and coding agents
- [Lab guide](episodes/message-queues/lab/README.md): run the real experiments
- [docs/trace-format.md](docs/trace-format.md): what a recording contains
- [docs/design/art.md](docs/design/art.md): characters, scenes and how to change them
- [docs/adr](docs/adr): architecture decisions
