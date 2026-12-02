import base from './vitest.tools.config.mts';
export default {...base,resolve:{...base.resolve,alias:{...base.resolve?.alias,'@':process.env.SEARCH_BENCH_BASELINE || base.root!}},test:{...base.test,include:['lib/__tests__/search_latency_benchmark.test.ts']}};
