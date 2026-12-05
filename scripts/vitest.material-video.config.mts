import { mergeConfig } from 'vitest/config';
import base from './vitest.camera.config.mts';
export default mergeConfig(base,{test:{include:['app/**/__tests__/search-submit.test.tsx','lib/__tests__/material-video.test.ts','app/**/__tests__/material-video.test.tsx','app/**/__tests__/camera-modal.test.tsx']}});
