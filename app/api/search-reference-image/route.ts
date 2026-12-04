import {referenceJpeg} from '@/lib/searchReferenceImage';
import {readReference} from '@/lib/searchReferenceToken';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;
export async function GET(request: Request) {
  try {
    const token=new URL(request.url).searchParams.get('token')??'';
    if(!process.env.OPENAI_API_KEY) return new Response(null,{status:503});
    const url=readReference(token,process.env.OPENAI_API_KEY);
    const jpeg=await referenceJpeg(url);
    return new Response(new Uint8Array(jpeg),{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, max-age=600','X-Content-Type-Options':'nosniff'}});
  } catch {return new Response(null,{status:410});}
}
