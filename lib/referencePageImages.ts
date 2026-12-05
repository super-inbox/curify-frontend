import {publicHttpsUrl} from './publicReferenceFetch';
function attrs(tag:string){const out:Record<string,string>={};for(const m of tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g))out[m[1].toLowerCase()]=m[2];return out;}
/** Extract only URLs declared in the fetched page, never model-produced URLs. */
export function extractPageImages(html:string,pageUrl:string,query=""):string[]{
 const urls:string[]=[];const descriptions=new Map<string,string>();
 const add=(value:unknown,description="")=>{if(typeof value!=='string')return;try{const u=publicHttpsUrl(new URL(value.replace(/&amp;/g,'&').replace(/&#38;/g,'&'),pageUrl).href).href;if(!urls.includes(u))urls.push(u);descriptions.set(u,(descriptions.get(u)??"")+" "+description);}catch{}};
 for(const tag of html.match(/<meta\b[^>]*>/gi)??[]){const a=attrs(tag);if(['og:image','twitter:image','twitter:image:src'].includes(a.property??a.name))add(a.content);}
 // ImageObject / image metadata often points to the project while OG is a logo.
 const walk=(v:any,depth=0)=>{if(!v||depth>6)return;if(Array.isArray(v)){v.slice(0,20).forEach(x=>walk(x,depth+1));return;}if(typeof v!=='object')return;
 if(v['@type']==='ImageObject'){add(v.contentUrl);add(v.url);}if(typeof v.image==='string')add(v.image);else walk(v.image,depth+1);
 for(const [k,x]of Object.entries(v))if(k!=='image'&&typeof x==='object')walk(x,depth+1);};
 for(const block of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{walk(JSON.parse(block[1]));}catch{}}
 for(const tag of html.match(/<img\b[^>]*>/gi)??[]){const a=attrs(tag);if(/logo|avatar|icon|tracking|pixel/i.test([a.alt,a.class,a.src].join(' ')))continue;
 if(a.width&&Number(a.width)>0&&Number(a.width)<300)continue;
 const set=(a['data-srcset']??a.srcset??'').split(',').map(x=>x.trim().split(/\s+/)).filter(x=>x[0]);
 // Review runs at 768 px: use the smallest declared adequate width, not a
 // multi-megabyte original plus its fallback copy. Never synthesize URLs.
 const widths=set.filter(x=>/^\d+w$/.test(x[1]??'')).sort((a,b)=>parseFloat(a[1])-parseFloat(b[1]));
 const chosen=widths.find(x=>parseFloat(x[1])>=768)??widths.at(-1)??set[0];
 if(chosen?.[0])add(chosen[0],a.alt??"");else add(a['data-src']??a.src,a.alt??"");
 }
 const tokens=(query.toLowerCase().match(/[a-z]{3,}/g)??[]).filter(t=>!['the','and','for','design','image','reference'].includes(t));
 const score=(url:string)=>{const label=(url+' '+descriptions.get(url)).toLowerCase();return tokens.filter(t=>label.includes(t)).length;};
 // A later project image can be more relevant than the OG/header or the first
 // navigation image. Ranking selects from actual page evidence, not guessed URLs.
 return urls.sort((a,b)=>score(b)-score(a)).slice(0,32);
}
export function referenceQuality(v:any):number {
 if(typeof v?.visible_text!=='string'||/\blorem\s+ipsum\b|\btitle\s*0?\d\b|\byour\s+(?:title|text|content)\b/i.test(v.visible_text))return 0;
 // Fail closed on subtype and composition evidence, not a generic relevance vote.
 if(typeof v?.observed_subject!=='string'||!v.observed_subject.trim()||typeof v?.subject_evidence!=='string'||!v.subject_evidence.trim())return 0;
 if(!['exact','narrower'].includes(v.subject_relation))return 0;
 if(!['exact','narrower','broader','unknown'].includes(v.source_subject_relation))return 0;
 if(!Number.isFinite(v.artifact_area_fraction)||v.artifact_area_fraction<0.6||v.artifact_area_fraction>1)return 0;
 if(v.presentation==='environment_mockup'||!['standalone_artifact','product_design'].includes(v.presentation))return 0;
 if(v?.complete_for_task!==true||v?.artifact_dominates!==true||v?.subject_match!==true||v?.output_match!==true||v?.inspectable!==true)return 0;
 return Number.isFinite(v.quality)&&v.quality>=3&&v.quality<=5?v.quality:0;
}

/** Give distinct source sites a chance before retrying siblings from one host. */
export function diversifyReferenceSources<T extends {url:string}>(sources:T[],limit=8):T[] {
 const seen=new Set<string>();const first:T[]=[];const rest:T[]=[];
 for(const source of sources){let host:string;try{host=publicHttpsUrl(source.url).hostname.replace(/^www\./,'');}catch{continue;}
  if(seen.has(host))rest.push(source);else{seen.add(host);first.push(source);}
 }
 return [...first,...rest].slice(0,limit);
}
