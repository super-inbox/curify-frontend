import {it,expect,vi} from 'vitest';
import fs from 'node:fs';
// CLI has no Next Data Cache. Measure process cold/warm behavior without pretending
// this validates shared cross-instance persistence.
vi.mock('next/cache',()=>({unstable_cache:(fn:unknown)=>fn}));
import {buildSearchGenerationPlan} from '@/lib/searchGenerationPlan';
it.skipIf(process.env.RUN_PLAN_BENCH!=='1')('measures cold and repeated fully audited plans',async()=>{
 const rows=[];
 for(let round=0;round<2;round++)for(const query of ['mountain bike 3d drawing','Jupiter structure diagram','秘鲁太阳神印蒂 人物档案']){
  const start=performance.now();const plan=await buildSearchGenerationPlan(query,query.includes('印蒂')?'zh':'en');
  rows.push({query,round,ms:performance.now()-start,status:plan.status,directions:plan.directions.map(d=>({template_id:d.template_id,params:d.params}))});
  fs.writeFileSync(process.env.SEARCH_BENCH_OUTPUT!,JSON.stringify(rows,null,2));
  expect(plan.status).toBe('ready');
 }
 fs.writeFileSync(process.env.SEARCH_BENCH_OUTPUT!,JSON.stringify(rows,null,2));console.log(rows);
},120000);
