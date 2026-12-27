import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{apps,packages,episodes}/*/{src,tests,story,lab}/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/*.integration.test.ts', '**/e2e/**'],
  },
});
