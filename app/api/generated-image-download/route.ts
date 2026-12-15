import {generatedImageUrl} from '@/lib/generatedImageDownload';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:Request) {
 const url=generatedImageUrl(new URL(request.url).searchParams.get('url')??'');
 if(!url)return new Response('Invalid generated image',{status:400});
 try {
  const upstream=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000),cache:'no-store'});
  const type=upstream.headers.get('content-type')?.split(';')[0]??'';
  if(!upstream.ok || !['image/jpeg','image/png','image/webp'].includes(type) || !upstream.body)return new Response('Image unavailable',{status:502});
  const max=12*1024*1024;
  if(Number(upstream.headers.get('content-length'))>max){await upstream.body.cancel();return new Response('Image too large',{status:502});}
  const reader=upstream.body.getReader();const chunks:Uint8Array[]=[];let size=0;
  try {
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max)return new Response('Image too large',{status:502});chunks.push(value);}
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  if(!size)return new Response('Image unavailable',{status:502});
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  const name=url.pathname.split('/').pop()!;
  return new Response(bytes,{headers:{'Content-Type':type,'Content-Disposition':`attachment; filename="${name}"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response('Image unavailable',{status:502});}
}
