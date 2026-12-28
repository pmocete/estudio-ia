import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/{unit,content,python}/**/*.test.ts'],
    testTimeout: 10_000,
  },
});
