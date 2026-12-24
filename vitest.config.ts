import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts, whose root is the shell UI.
export default defineConfig({
  test: { include: ['tests/**/*.test.ts'] },
});
