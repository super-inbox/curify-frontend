import {afterEach,expect,it,vi} from 'vitest';
import {getSearchGenerationPlan} from '../searchPlanClient';
afterEach(()=>vi.unstubAllGlobals());
it('navigation preload and hydrated planner share the same request and retain audited results',async()=>{
 const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({status:'ready',directions:[{template_id:'test'}]})});
 vi.stubGlobal('fetch',fetcher);
 const [first,second]=await Promise.all([getSearchGenerationPlan(' Jupiter Structure Diagram ','en'),getSearchGenerationPlan('jupiter structure diagram','en')]);
 expect(fetcher).toHaveBeenCalledTimes(1);expect(second).toEqual(first);
 await getSearchGenerationPlan('jupiter structure diagram','en');expect(fetcher).toHaveBeenCalledTimes(1);
});
it('does not retain unavailable plans',async()=>{
 const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({status:'unavailable'})});
 vi.stubGlobal('fetch',fetcher);
 await getSearchGenerationPlan('retry-test','en');await getSearchGenerationPlan('retry-test','en');
 expect(fetcher).toHaveBeenCalledTimes(2);
});
