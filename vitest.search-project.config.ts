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
    environment: 'node',
    include: ['lib/__tests__/generatedImageDownload.test.ts', 'lib/__tests__/downloadGeneratedFile.test.ts', 'lib/__tests__/journey.test.ts', 'lib/__tests__/search_reference_stream.test.ts', 'lib/__tests__/search_provider_failure.test.ts', 'lib/__tests__/workspaceStudio.test.ts', 'lib/__tests__/search_material_batch.test.tsx', 'lib/__tests__/search_own_material.test.tsx', 'lib/__tests__/search_own_material_service.test.ts'],
  },
});
