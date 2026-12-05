import base from './vitest.camera.config.mts';
export default {...base,test:{...base.test,include:['lib/__tests__/search_generation_selection.test.tsx','lib/__tests__/template_parameter_hydration.test.tsx']}};
