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
  try {return NextResponse.json({directions:await getSearchWebReferences(query,typeof body.locale==='string'?body.locale.slice(0,10):'en')});}
  catch (error) {const reason=searchProviderFailure(error,'reference_fetch_failed'); console.info('[search-web-references]',{status:'unavailable',reason}); return NextResponse.json({error:'references_unavailable',reason},{status:503});}
}
