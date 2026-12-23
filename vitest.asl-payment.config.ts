import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  esbuild: {jsx: "automatic"},
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('.', import.meta.url)),
      // See lib/__tests__/_stubs/server-only.ts.
      'server-only': fileURLToPath(
        new URL('./lib/__tests__/_stubs/server-only.ts', import.meta.url)
      ),
    },
  },
  test: {
    name: 'unit',
    environment: 'jsdom',
    include: [
      'lib/__tests__/video-submission.test.tsx',
      'lib/__tests__/asl-payment.test.tsx',
      'lib/__tests__/topup-asl.test.tsx',
      'lib/__tests__/checkout-success.test.tsx',
    ],
  },
});
