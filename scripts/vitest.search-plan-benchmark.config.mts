import {defineConfig} from 'vitest/config';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const source=process.env.SEARCH_BENCH_BASELINE || root;
export default defineConfig({root,resolve:{alias:{'@':source,'server-only':`${root}/lib/__tests__/_stubs/server-only.ts`}},test:{environment:'node',include:['lib/__tests__/search_plan_latency_benchmark.test.ts'],testTimeout:90000}});
