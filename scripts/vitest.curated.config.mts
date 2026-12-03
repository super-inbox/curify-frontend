import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
export default defineConfig({ root, resolve: { alias: { '@': root } }, test: { environment: 'node', include: ['lib/__tests__/curatedSearchQueries.test.ts'] } });
