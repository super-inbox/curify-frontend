import base from '../vitest.unit.config';
export default {...base,esbuild:{jsx:'automatic'},test:{...base.test,testTimeout:20000,maxWorkers:1,fileParallelism:false,include:[
 'lib/__tests__/learningSearchIntent.test.ts','lib/__tests__/ownedExampleReference.test.ts','lib/__tests__/bilingualExampleLanguages.test.ts','lib/__tests__/pinterestWorkbench.test.ts',
 'lib/__tests__/search_quality_page.test.ts','lib/__tests__/search_initial_phase.test.ts','lib/__tests__/search_p1_systemic.test.ts','lib/__tests__/searchExpansionIntent.test.ts','lib/__tests__/workspaceStudio.test.ts','lib/__tests__/journey.test.ts'
]}};
