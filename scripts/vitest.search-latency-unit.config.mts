import base from './vitest.tools.config.mts';
export default {...base,test:{...base.test,include:[
 'lib/__tests__/async_result_cache.test.ts',
 'lib/__tests__/template_preview_assets.test.ts',
 'lib/__tests__/search_provider_failure.test.ts',
 'lib/__tests__/search_generation_selection.test.tsx',
 'lib/__tests__/search_plan_client_cache.test.ts',
 'lib/__tests__/search_generation_plan.test.ts',
 'lib/__tests__/search_generation_validation.test.ts',
 'lib/__tests__/search_template_retrieval.test.ts',
 'lib/__tests__/search_generation_batch.test.ts'
]}};
