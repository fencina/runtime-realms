# 2. Repository structure

Status: accepted

## Decision

A small pnpm workspace with three kinds of package: `apps/web`, `packages/trace` and
`episodes/<episode>`.

`trace` is the only shared package because both the lab and the browser depend on the same contract.
Its recorder and replay parts are separate entry points, so Node code cannot leak into the browser.
The player, i18n and UI code stay in `apps/web`.

## Consequences

If a second episode needs to share more, extract it then, guided by two real uses.
