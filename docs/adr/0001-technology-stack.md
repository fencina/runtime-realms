# 1. Technology stack

Status: accepted

## Context

The site is mostly content with one highly interactive component. It must be static, cheap to host and
readable without JavaScript where possible.

## Decision

- **Astro with one React island.** Next.js adds server features we do not need; Vite alone would need
  hand-built routing, static rendering and SEO.
- **Node 26 LTS and pnpm workspaces.** Node runs the lab's TypeScript directly, without a build step.
- **TypeScript 6.0.** At the time of writing `typescript-eslint` and `@astrojs/check` do not support
  TypeScript 7.
- **Plain CSS** with custom properties. The interface is small and bespoke.
- **Shiki at build time** for code. Readers inspect code, they do not edit it, so CodeMirror and Monaco
  would be unused weight.
- **Zod** for one trace schema shared by recorder, CI and browser.
- **Vitest and Playwright** for tests.

Rendering technology is decided after the replay proof of concept.

## Consequences

Upgrading to TypeScript 7 waits on the lint and Astro tooling.
