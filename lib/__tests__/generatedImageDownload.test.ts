import {it,expect,vi,afterEach} from 'vitest';
import {generatedImageUrl} from '../generatedImageDownload';
import {GET} from '../../app/api/generated-image-download/route';
afterEach(()=>vi.unstubAllGlobals());
it('rejects arbitrary hosts, credentials, redirects and non-generated paths before fetching',async()=>{
 const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
 for(const value of ['http://storage.googleapis.com/curify-static/images/nano_insp/a.jpg','https://evil.example/a.jpg','https://storage.googleapis.com.evil.example/a.jpg','https://secret@storage.googleapis.com/curify-static/images/nano_insp/a.jpg','https://storage.googleapis.com/other-bucket/a.jpg','https://storage.googleapis.com/curify-static/images/nano_insp/../private.jpg']){
  expect(generatedImageUrl(value)).toBeNull();expect((await GET(new Request('https://www.curify-ai.com/api/generated-image-download?url='+encodeURIComponent(value)))).status).toBe(400);
 }
 expect(fetcher).not.toHaveBeenCalled();
});
it('serves only a bounded image attachment and never follows upstream redirects',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'image/jpeg'}})));
 const r=await GET(new Request('https://www.curify-ai.com/api/generated-image-download?url='+encodeURIComponent('https://storage.googleapis.com/curify-static/images/nano_insp/card.jpg?X-Goog-Signature=test')));
 expect(r.status).toBe(200);expect(r.headers.get('content-disposition')).toBe('attachment; filename="card.jpg"');expect(r.headers.get('cache-control')).toBe('private, no-store');expect((await r.arrayBuffer()).byteLength).toBe(3);
 expect(fetch).toHaveBeenCalledWith(expect.any(URL),expect.objectContaining({redirect:'error'}));
});
it('does not save HTML or oversized upstream responses',async()=>{
 for(const headers of [{'content-type':'text/html'},{'content-type':'image/jpeg','content-length':String(13*1024*1024)}] as Record<string,string>[]){
  vi.stubGlobal('fetch',vi.fn(async()=>new Response('no',{headers})));
  expect((await GET(new Request('https://www.curify-ai.com/api/generated-image-download?url='+encodeURIComponent('https://storage.googleapis.com/curify-static/images/nano_insp/card.jpg')))).status).toBe(502);
 }
});
