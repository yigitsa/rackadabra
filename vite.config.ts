import { defineConfig } from 'vitest/config';

// JSX is compiled by Vite itself, using the Preact settings in tsconfig.json.
export default defineConfig({
  base: './',
  // Keeps light-dark() as written: the rewrite for older browsers ignores the theme switch.
  build: { cssTarget: 'chrome123' },
  test: { include: ['tests/**/*.test.ts'] },
});
