import {it,expect} from 'vitest';
import {createProgressiveResultCache} from '../progressiveResultCache';
import {consumeReferenceResponse} from '../searchReferenceStream';
const direction={kind:'web_reference',template_id:'web-1',title:'人体结构',params:{},reason:'',confidence:1};
it('fans out in-flight candidates, replays history to a late subscriber and caches final results',async()=>{
 const cache=createProgressiveResultCache<any>(10000,5);let emit!:(v:any)=>void;let finish!:(v:any[])=>void;let calls=0;
 const load=(send:(v:any)=>void)=>{calls++;emit=send;return new Promise<any[]>(r=>finish=r);};
 const a:any[]=[];const b:any[]=[];const abort=new AbortController();
 const first=cache('key',load,v=>a.push(v),abort.signal);await Promise.resolve();emit({id:1});
 const second=cache('key',load,v=>b.push(v));expect(b).toEqual([{id:1}]);abort.abort();emit({id:2});
 expect(a).toEqual([{id:1}]);expect(b).toEqual([{id:1},{id:2}]);finish([{id:2},{id:1}]);await Promise.all([first,second]);
 const warm:any[]=[];await cache('key',load,v=>warm.push(v));expect(calls).toBe(1);expect(warm).toEqual([{id:2},{id:1}]);
});
it('does not cache errors or let a disconnected listener fail the shared work',async()=>{
 const cache=createProgressiveResultCache<any>(1000,2);
 await expect(cache('x',async emit=>{emit({id:1});throw Error('failed');},()=>{throw Error('closed');})).rejects.toThrow('failed');
 expect(await cache('x',async()=>[{id:2}])).toEqual([{id:2}]);
});
it('delivers a split UTF-8 reference before completion and surfaces a late stream error',async()=>{
 let controller!:ReadableStreamDefaultController<Uint8Array>;
 const response=new Response(new ReadableStream({start(c){controller=c;}}),{headers:{'Content-Type':'application/x-ndjson'}});
 const seen:any[]=[];const result=consumeReferenceResponse(response,d=>seen.push(d));
 const bytes=new TextEncoder().encode(JSON.stringify({type:'reference',direction})+'\n');
 for(let i=0;i<bytes.length;i+=3)controller.enqueue(bytes.slice(i,i+3));
 await new Promise(r=>setTimeout(r,0));expect(seen[0].title).toBe('人体结构');
 controller.enqueue(new TextEncoder().encode('{"type":"error"}\n'));await expect(result).rejects.toThrow('references_unavailable');expect(seen).toHaveLength(1);
});
it('rejects a truncated stream and accepts an explicit empty completion',async()=>{
 const response=(body:string)=>new Response(body,{headers:{'content-type':'application/x-ndjson'}});
 await expect(consumeReferenceResponse(response('{"type":"start"}\n'),()=>{})).rejects.toThrow('truncated');
 await expect(consumeReferenceResponse(response('{"type":"done"}\n'),()=>{})).resolves.toBeUndefined();
});
it('cancels a pending reader when the query is abandoned',async()=>{
 const controller=new AbortController();let cancelled=false;
 const response=new Response(new ReadableStream({cancel(){cancelled=true;}}),{headers:{'content-type':'application/x-ndjson'}});
 const result=consumeReferenceResponse(response,()=>{throw Error('stale result');},controller.signal);controller.abort();
 await expect(result).rejects.toThrow('aborted');expect(cancelled).toBe(true);
});
