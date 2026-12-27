import { defineConfig } from 'vitest/config';

// JSX is compiled by Vite itself, using the Preact settings in tsconfig.json.
export default defineConfig({
  base: './',
  test: { include: ['tests/**/*.test.ts'] },
});
