import {createHash} from 'node:crypto';
import raw from '@/public/data/nano_inspiration.json';
type Example = {id:string;template_id:string;params?:Record<string,unknown>;asset?:{preview_image_url?:string;image_url?:string}};
const examples=raw as Example[];
const byTemplate=new Map<string,Example[]>();
for(const e of examples) byTemplate.set(e.template_id,[...(byTemplate.get(e.template_id)??[]),e]);
export const SEARCH_PREVIEW_VERSION=createHash('sha256').update(JSON.stringify(examples.map(e=>[e.id,e.template_id,e.params,e.asset]))).digest('hex');
export function previewSubject(params:Record<string,unknown>):string {
 return Object.values(params).map(v=>String(v).split(/;\s*requested subject and output:/i)[0]).join(' · ').slice(0,160);
}
function terms(value:string):Set<string> {
 const stop=new Set(['a','an','the','of','with','and','for','design','drawing','3d','view']);
 return new Set((value.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu)??[]).filter(t=>!stop.has(t)));
}
export function selectTemplatePreview(templateId:string, params:Record<string,string>, fallback?:string) {
 const subject=previewSubject(params);const query=terms(subject);
 const candidates=(byTemplate.get(templateId)??[]).flatMap(e=>{
  const sample=previewSubject(e.params??{});const words=terms(sample);
  const score=query.size?[...query].filter(t=>words.has(t)).length/query.size:0;
  const url=e.asset?.preview_image_url??e.asset?.image_url;
  return url && score>=0.75?[{e,sample,url,score}]:[];
 }).sort((a,b)=>b.score-a.score || a.e.id.localeCompare(b.e.id));
 const best=candidates[0];
 if(best) return {og_image:best.url,preview_kind:'matched_example' as const,preview_example_id:best.e.id,sample_subject:best.sample,requested_subject:subject};
 const sample=(byTemplate.get(templateId)??[]).find(e=>e.asset?.preview_image_url===fallback || e.asset?.image_url===fallback);
 return {og_image:fallback,preview_kind:!fallback || fallback==='/template-preview-unavailable.svg'?'unavailable' as const:'template_sample' as const,
  sample_subject:sample?previewSubject(sample.params??{}):undefined,requested_subject:subject};
}
