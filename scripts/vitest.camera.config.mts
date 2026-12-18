import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
export default defineConfig({ root, resolve: { alias: { '@': root } }, esbuild: { jsx: 'automatic' }, test: { environment: 'jsdom', include: ['lib/__tests__/video-upload-response.test.ts', 'lib/__tests__/camera-recording.test.tsx', 'app/**/__tests__/creation-cards.test.tsx', 'app/**/__tests__/camera-upload.test.tsx', 'app/**/__tests__/camera-modal.test.tsx', 'app/**/__tests__/browse-preview-share.test.tsx'] } });
