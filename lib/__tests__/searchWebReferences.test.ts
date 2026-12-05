import {describe,it,expect,vi} from 'vitest';
import {isPublicIPv4,publicHttpsUrl} from '../publicReferenceFetch';
import {signReference,readReference} from '../searchReferenceToken';
import {extractPreview} from '../searchWebReferences';
import {imageService} from '@/services/image';
import {freeformGenerateService} from '@/services/freeformGenerate';
import {runSearchGenerationBatch,startReferenceGeneration} from '@/services/searchGenerationBatch';
describe('external reference safety and routing',()=>{
  it('rejects private hosts, credentials and non-HTTPS sources',()=>{
    for(const ip of ['127.0.0.1','10.0.0.1','169.254.169.254','172.16.0.1','192.168.1.1','100.64.0.1','::1']) expect(isPublicIPv4(ip)).toBe(false);
    expect(isPublicIPv4('8.8.8.8')).toBe(true);
    for(const url of ['http://example.com','https://localhost','https://a:b@example.com','https://example.com:8443','https://[::1]']) expect(()=>publicHttpsUrl(url)).toThrow();
  });
  it('only accepts unexpired signed reference URLs',()=>{
    const token=signReference('https://example.com/a.jpg','secret',1000);
    expect(readReference(token,'secret',1001)).toBe('https://example.com/a.jpg');
    expect(()=>readReference(token,'wrong',1001)).toThrow();
    expect(()=>readReference(token,'secret',3601001)).toThrow();
    expect(()=>readReference(token+'x','secret',1001)).toThrow();
  });
  it('extracts actual page metadata, rejects unsafe images and resolves relative URLs',()=>{
    expect(extractPreview('<meta content="/shoe.jpg?a=1&amp;b=2" property="og:image">','https://example.com/p')).toBe('https://example.com/shoe.jpg?a=1&b=2');
    expect(extractPreview('<meta property="og:image" content="http://127.0.0.1/secret">','https://example.com')).toBeNull();
    expect(extractPreview('model says image is example.com/imaginary.jpg','https://example.com')).toBeNull();
  });
  it('imports verified reference bytes before invoking authenticated freeform generation',async()=>{
    const fetchMock=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(new Blob(['image'],{type:'image/jpeg'})));
    const upload=vi.spyOn(imageService,'uploadImage').mockResolvedValue({blob_url:'images/user/reference.jpg',image_id:'asset'});
    const generate=vi.spyOn(freeformGenerateService,'generate').mockResolvedValue({success:true,project_id:'freeform'});
    const direction={kind:'web_reference' as const,template_id:'web-reference-1',title:'Shoe',params:{},reason:'',confidence:1,prompt:'Create a sneaker concept',reference_image_url:'/api/search-reference-image?token=signed'};
    try {
      await startReferenceGeneration(direction);
      expect(upload).toHaveBeenCalledTimes(1);
      expect(generate).toHaveBeenCalledWith({prompt:direction.prompt,reference_image_url:'images/user/reference.jpg',source_prompt_id:'web-reference-1'});
      await expect(startReferenceGeneration({...direction,reference_image_url:'https://unverified.example/image.jpg'})).rejects.toThrow();
      fetchMock.mockResolvedValueOnce(new Response(null,{status:410}));
      await expect(startReferenceGeneration(direction)).rejects.toThrow('expired');
      expect(generate).toHaveBeenCalledTimes(1);
    } finally {vi.restoreAllMocks();}
  });
  it('dispatches a mixed selection to template and reference generation separately',async()=>{
    const start=vi.fn(async()=>({success:true,project_id:'template-project'}));
    const startReference=vi.fn(async(_direction: {prompt?: string})=>({success:true,project_id:'reference-project'}));
    const results=await runSearchGenerationBatch([
      {template_id:'template-shoe',title:'Shoe',params:{subject:'sneaker'},reason:'',confidence:1},
      {template_id:'web-reference-shoe',kind:'web_reference',title:'Reference',params:{},prompt:'sneaker design',reference_image_url:'/api/search-reference-image?token=test',reason:'',confidence:1},
    ],{locale:'en'},{start,startReference,poll:async id=>'https://example.com/'+id+'.jpg'});
    expect(start).toHaveBeenCalledTimes(1);expect(startReference).toHaveBeenCalledTimes(1);
    expect(startReference.mock.calls[0][0].prompt).toBe('sneaker design');
    expect(results.map(x=>x.status)).toEqual(['completed','completed']);
  });
});

it('tries diverse source sites before multiple pages from one blocked host',async()=>{
 const {diversifyReferenceSources}=await import('../referencePageImages');
 const sources=[{url:'https://portfolio.example/a'},{url:'https://portfolio.example/b'},{url:'https://portfolio.example/c'},{url:'https://studio.example/project'},{url:'https://editorial.example/design'}];
 expect(diversifyReferenceSources(sources,3).map(s=>s.url)).toEqual([sources[0].url,sources[3].url,sources[4].url]);
 expect(diversifyReferenceSources([{url:'http://127.0.0.1/private'},...sources],3)).toHaveLength(3);
});
