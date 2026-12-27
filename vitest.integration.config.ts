import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['episodes/*/lab/tests/**/*.integration.test.ts'],
    // Scenarios share one broker and one queue, so they must not overlap.
    fileParallelism: false,
    testTimeout: 45_000,
  },
});
