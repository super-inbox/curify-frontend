import base from './vitest.search-review-ui.config.mts';
export default {...base,test:{...base.test,include:[...base.test.include,'lib/__tests__/search_material_batch.test.tsx','lib/__tests__/search_own_material.test.tsx','lib/__tests__/search_own_material_service.test.ts']}};
