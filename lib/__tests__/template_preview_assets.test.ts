import {describe,it,expect} from 'vitest';
import {createRequire} from 'node:module';
const {validateManifest,previewUrl,verifyRemote}=createRequire(import.meta.url)('../../scripts/validate_template_preview_assets.cjs');
const templates=[{id:'a',allow_generation:true,og_image:'/images/a.jpg'}];
const examples=[{id:'example-a',template_id:'a',asset:{preview_image_url:'/images/a.jpg'}}];
const manifest={templates:{a:{state:'ready',url:'/images/a.jpg',source:{kind:'example',example_id:'example-a'}}}};
describe('canonical template preview gate',()=>{
 it('accepts a consistent owned example',()=>expect(validateManifest(templates,examples,manifest)).toEqual([]));
 it('blocks drift instead of randomly selecting another example',()=>expect(validateManifest([{...templates[0],og_image:'/images/missing.jpg'}],examples,manifest)).not.toEqual([]));
 it('blocks references to another template or a removed example',()=>{
   expect(validateManifest(templates,[{...examples[0],template_id:'other'}],manifest)).not.toEqual([]);
   expect(validateManifest(templates,[],manifest)).not.toEqual([]);
 });
 it('blocks newly added templates without provenance',()=>expect(validateManifest([...templates,{id:'b',allow_generation:true}],examples,manifest)).not.toEqual([]));
 it('uses real app URL routing and percent encoding',()=>{
   expect(previewUrl('/images/a b.jpg')).toBe('https://cdn.curify-ai.com/images/a%20b.jpg');
   expect(previewUrl('/generation-examples/a.jpg')).toBe('https://www.curify-ai.com/generation-examples/a.jpg');
 });
 it('rejects HTML soft-404s and missing objects, accepts images',async()=>{
   for(const [status,type,ok] of [[200,'text/html',false],[404,'image/jpeg',false],[200,'image/jpeg',true]] as const){
     expect((await verifyRemote('https://cdn.curify-ai.com/a.jpg',async()=>new Response('',{status,headers:{'content-type':type}}))).ok).toBe(ok);
   }
 });
 it('allows explicit missing-preview state but never marks it ready',()=>{
   const x={templates:{a:{state:'unavailable',url:'/template-preview-unavailable.svg',source:{kind:'unavailable',reason:'No verified original'}}}};
   expect(validateManifest([{...templates[0],og_image:x.templates.a.url}],examples,x)).toEqual([]);
   x.templates.a.state='ready';expect(validateManifest(templates,examples,x)).not.toEqual([]);
 });
});
