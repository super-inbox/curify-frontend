import {NextResponse} from 'next/server';
import {buildSearchResults} from '@/lib/searchResults.server';
import type {SearchResultsProps} from '@/app/[locale]/(public)/search/SearchResultsClient';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const locales = new Set(['en','zh','es','fr','de','ja','ko','hi','ru','tr']);
export async function POST(request:Request) {
  let body;
  try {body=await request.json();} catch {return NextResponse.json({error:'invalid JSON'},{status:400});}
  if (!body || typeof body.query !== 'string' || !body.query.trim() || body.query.length>200 || !locales.has(body.locale)) return NextResponse.json({error:'invalid search'},{status:400});
  const within=typeof body.within==='string' ? body.within.slice(0,100) : '';
  const intent=typeof body.intent==='string' ? body.intent.slice(0,100) : '';
  const started=performance.now();
  if(request.headers.get('accept')?.includes('application/x-ndjson')){
    const encoder=new TextEncoder();let closed=false;
    const stream=new ReadableStream({
      async start(controller){
        const emit=(event:unknown)=>{if(!closed&&!request.signal.aborted)controller.enqueue(encoder.encode(JSON.stringify(event)+'\n'));};
        try{
          const element=await buildSearchResults({params:Promise.resolve({locale:body.locale}),searchParams:Promise.resolve({q:body.query,within,intent})},{phase:body.phase==='initial'?'initial':'expanded',onProgress:stage=>emit({type:'progress',stage}),onPartial:props=>emit({type:'results',props})});
          const props=element.props as SearchResultsProps;
          if(typeof props.query!=='string')throw Error('not_search_results');
          emit({type:'results',props});emit({type:'done'});
        }catch{emit({type:'error'});}finally{if(!closed){closed=true;controller.close();}}
      },cancel(){closed=true;}
    });
    return new Response(stream,{headers:{'Content-Type':'application/x-ndjson','Cache-Control':'no-store','X-Accel-Buffering':'no'}});
  }
  try {
    const element=await buildSearchResults({params:Promise.resolve({locale:body.locale}),searchParams:Promise.resolve({q:body.query,within,intent})},{phase:body.phase==='initial'?'initial':'expanded'});
    const props=element.props as SearchResultsProps;
    if (typeof props.query !== 'string') return NextResponse.json({error:'not a search result'},{status:400});
    return NextResponse.json(props,{headers:{'Cache-Control':'no-store','Server-Timing':`search;dur=${(performance.now()-started).toFixed(1)}`}});
  } catch {
    return NextResponse.json({error:'additional results unavailable'},{status:503});
  }
}
