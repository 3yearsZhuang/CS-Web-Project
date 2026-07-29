import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['{src,tools/tests}/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['tools/tests/e2e/**', 'node_modules/**', '.build/**'],
    passWithNoTests: true,
  },
});
