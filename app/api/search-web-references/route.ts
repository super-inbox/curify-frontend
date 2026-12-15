import {searchProviderFailure} from '@/lib/searchProviderFailure';
import {NextResponse} from 'next/server';
import {getSearchWebReferences} from '@/lib/searchWebReferences';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const requests=new Map<string,{count:number;expires:number}>();
export async function POST(request: Request) {
  let body; try {body=await request.json();} catch {return NextResponse.json({error:'invalid_json'},{status:400});}
  const query=typeof body.query==='string'?body.query.trim():'';
  if(!query || query.length>200) return NextResponse.json({error:'invalid_query'},{status:400});
  const ip=request.headers.get('x-forwarded-for')?.split(',')[0]??'unknown';
  const now=Date.now(); const recent=requests.get(ip);
  if(recent && recent.expires>now && recent.count>=12) return NextResponse.json({error:'rate_limited'},{status:429});
  if(requests.size>2000) for(const [key,value] of requests) if(value.expires<=now) requests.delete(key);
  if(requests.size>2000) return NextResponse.json({error:'busy'},{status:503});
  requests.set(ip,{count:recent && recent.expires>now?recent.count+1:1,expires:recent && recent.expires>now?recent.expires:now+60_000});
  if(request.headers.get('accept')?.includes('application/x-ndjson')){
    const encoder=new TextEncoder();const detached=new AbortController();
    const signal=AbortSignal.any([request.signal,detached.signal]);
    const stream=new ReadableStream<Uint8Array>({
      start(controller){
        const send=(event:unknown)=>{if(!signal.aborted)try{controller.enqueue(encoder.encode(JSON.stringify(event)+'\n'));}catch{detached.abort();}};
        // Start the HTTP stream before discovery; only reviewed candidates are
        // ever emitted. Errors after headers are explicit stream events.
        send({type:'start'});
        void getSearchWebReferences(query,typeof body.locale==='string'?body.locale.slice(0,10):'en',{signal,onReference:direction=>send({type:'reference',direction}),onProgress:progress=>send({type:'progress',progress})})
          .then(()=>send({type:'done'}))
          .catch(error=>{const reason=searchProviderFailure(error,'reference_fetch_failed');console.info('[search-web-references]',{status:'unavailable',reason});send({type:'error',reason});})
          .finally(()=>{try{controller.close();}catch{/* client left */}});
      },cancel(){detached.abort();}
    });
    return new Response(stream,{headers:{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'}});
  }
  try {return NextResponse.json({directions:await getSearchWebReferences(query,typeof body.locale==='string'?body.locale.slice(0,10):'en')});}
  catch (error) {const reason=searchProviderFailure(error,'reference_fetch_failed'); console.info('[search-web-references]',{status:'unavailable',reason}); return NextResponse.json({error:'references_unavailable',reason},{status:503});}
}
