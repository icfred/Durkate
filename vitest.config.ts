import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environmentMatchGlobs: [
      ['packages/client/**', 'happy-dom'],
      ['**', 'node'],
    ],
  },
});
