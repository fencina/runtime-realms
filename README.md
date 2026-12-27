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
```

## Documentation

- [PRODUCT.md](PRODUCT.md): vision, audience, scope
- [ARCHITECTURE.md](ARCHITECTURE.md): modules, boundaries, data flow
- [ROADMAP.md](ROADMAP.md): milestones and status
- [AGENTS.md](AGENTS.md): working conventions for people and coding agents
- [docs/adr](docs/adr): architecture decisions
