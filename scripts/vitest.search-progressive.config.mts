import base from './vitest.tools.config.mts';
export default {...base,test:{...base.test,include:['lib/__tests__/search_results_progressive.test.tsx','lib/__tests__/search_initial_phase.test.ts']}};
