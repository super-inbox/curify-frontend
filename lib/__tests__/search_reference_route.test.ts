import {it,expect,vi} from 'vitest';
const mock=vi.hoisted(()=>({get:vi.fn()}));
vi.mock('../searchWebReferences',()=>({getSearchWebReferences:mock.get}));
import {POST} from '@/app/api/search-web-references/route';
const request=(stream=true)=>new Request('http://localhost/api/search-web-references',{method:'POST',headers:{'content-type':'application/json',...(stream?{accept:'application/x-ndjson'}:{})},body:JSON.stringify({query:'test',locale:'en'})});
it('flushes a reviewed reference before completion and reports later errors in the stream',async()=>{
 let emit!:(v:any)=>void;let fail!:(e:any)=>void;
 mock.get.mockImplementation((_q,_l,opts)=>{emit=opts.onReference;return new Promise((_resolve,reject)=>fail=reject);});
 const response=await POST(request());expect(response.headers.get('content-type')).toContain('ndjson');
 const reader=response.body!.getReader();const decode=(v:any)=>new TextDecoder().decode(v.value);
 expect(decode(await reader.read())).toContain('start');
 emit({kind:'web_reference',template_id:'verified',title:'Reviewed image'});
 expect(decode(await reader.read())).toContain('verified');
 fail(Error('provider timeout'));expect(decode(await reader.read())).toContain('error');
 expect((await reader.read()).done).toBe(true);
});
it('keeps legacy JSON responses and clean empty stream completion',async()=>{
 mock.get.mockResolvedValue([]);
 expect(await (await POST(request(false))).json()).toEqual({directions:[]});
 const text=await (await POST(request())).text();expect(text).toContain('"type":"done"');expect(text).not.toContain('"type":"reference"');
});
