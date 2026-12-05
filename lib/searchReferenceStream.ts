import type {SearchGenerationDirection} from './searchGenerationPlan';
/** Decode split UTF-8 / NDJSON chunks. Keep legacy JSON compatibility for
 * cached/older servers. A truncated stream is an error, not a successful empty. */
export async function consumeReferenceResponse(response:Response,onReference:(d:SearchGenerationDirection)=>void,signal?:AbortSignal,onProgress?:(p:{stage:'searching'|'fetching'|'reviewing';pages:number;images:number;reviewed:number;approved:number})=>void){
 if(!response.ok)throw Error('references_unavailable');
 if(!response.headers?.get('content-type')?.includes('application/x-ndjson')){const data=await response.json();if(!signal?.aborted)for(const d of data.directions??[])onReference(d);return;}
 if(!response.body)throw Error('reference_stream_missing');
 const reader=response.body.getReader();const decoder=new TextDecoder();let buffer='';let completed=false;
 const cancel=()=>{void reader.cancel().catch(()=>{});};signal?.addEventListener('abort',cancel,{once:true});
 const line=(text:string)=>{
  if(!text.trim())return;const event=JSON.parse(text);
  if(event.type==='error')throw Error('references_unavailable');
  if(event.type==='progress'&&['searching','fetching','reviewing'].includes(event.progress?.stage)){if(!signal?.aborted)onProgress?.(event.progress);return;}
  if(event.type==='done'){completed=true;return;}
  if(event.type==='reference'){
   const d=event.direction;
   if(!d||d.kind!=='web_reference'||typeof d.template_id!=='string'||typeof d.title!=='string')throw Error('invalid_reference_event');
   if(!signal?.aborted)onReference(d);
  }
 };
 try{
  while(!completed){if(signal?.aborted)throw Error('reference_stream_aborted');const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});
   if(buffer.length>1_000_000)throw Error('reference_stream_oversized');
   let end;while((end=buffer.indexOf('\n'))>=0){line(buffer.slice(0,end));buffer=buffer.slice(end+1);if(completed)break;}
   if(done){if(buffer.trim()&&!completed)line(buffer);break;}
  }
  if(signal?.aborted)throw Error('reference_stream_aborted');if(!completed)throw Error('reference_stream_truncated');
 }finally{signal?.removeEventListener('abort',cancel);await reader.cancel().catch(()=>{});reader.releaseLock();}
}
