import {expect,it} from 'vitest';
import {consumeSearchResults} from '../searchResultsStream';
const encoder=new TextEncoder();
it('publishes partial results before a slow gallery request finishes',async()=>{
 let source!:ReadableStreamDefaultController<Uint8Array>;
 const stream=new ReadableStream<Uint8Array>({start(c){source=c}});
 const events:unknown[]=[];
 let received!:()=>void;const first=new Promise<void>(resolve=>{received=resolve});
 const run=consumeSearchResults(new Response(stream),event=>{events.push(event);received()});
 source.enqueue(encoder.encode('{"type":"results","props":{"query":"cat"}}\n'));
 await first;expect(events).toHaveLength(1);
 source.enqueue(encoder.encode('{"type":"progress","stage":"gallery"}\n{"type":"done"}\n'));source.close();await run;
 expect(events).toHaveLength(3);
});
it('handles records split across network chunks',async()=>{
 const stream=new ReadableStream({start(c){for(const part of ['{"type":"prog','ress","stage":"expanding"}\n{"type":"done"}'])c.enqueue(encoder.encode(part));c.close();}});
 const events:unknown[]=[];await consumeSearchResults(new Response(stream),e=>events.push(e));expect(events).toHaveLength(2);
});
it('reports truncated streams without discarding already published results',async()=>{
 const events:unknown[]=[];
 await expect(consumeSearchResults(new Response('{"type":"results","props":{"query":"cat"}}\n'),e=>events.push(e))).rejects.toThrow('incomplete');
 expect(events).toHaveLength(1);
});
