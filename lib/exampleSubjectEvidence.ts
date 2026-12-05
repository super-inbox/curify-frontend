import taxonomy from './taxonomy.json';
import templates from '@/public/data/nano_templates.json';
import {FORMAT_TOKENS} from './searchSubject';
const aestheticStyles=new Set(taxonomy.content_styles.aesthetic.entries.map(e=>e.value));
const prompts=new Map(templates.map(t=>[t.id,Object.values(t.locales).map(l=>l.base_prompt).join(' ')]));
const outputWords=new Set([...FORMAT_TOKENS,'design','drawing','sketch','3d','guide','illustration','render','concept']);
const stopWords=new Set(['a','an','the','and','or','for','with','of','in','to']);
const words=(s:string):string[]=>s.toLowerCase().normalize('NFKC').match(/[a-z]+/g)??[];
const stem=(s:string)=>s.length>4&&s.endsWith('s')?s.slice(0,-1):s;
type SubjectRecord={template_id?:string;params?:Record<string,unknown>;locales?:Record<string,{title?:string}>;search_aliases?:string[];tags?:string[]};
/** Own identity and explicit artifact evidence, applied to every retrieval path.
 * Existing multilingual/compound constraints take precedence at the call site.
 * Tags can support modifiers, never establish the depicted identity alone. */
export function makeExampleSubjectGate(query:string) {
 const tokens=words(query).filter(t=>!stopWords.has(t));
 const subjects=tokens.filter(t=>!outputWords.has(t));
 if(!/^[\x20-\x7e]+$/.test(query)||tokens.length<2||!subjects.length)return ()=>true;
 const memo=new WeakMap<object,boolean>();
 const has=(text:string,token:string)=>words(text).some(w=>stem(w)===stem(token));
 return (record:SubjectRecord,templateTitle:string)=>{
  const cached=memo.get(record);if(cached!==undefined)return cached;
  // Long rendering briefs mention incidental entities (e.g. human hands in
  // ASL prompts); they are not a compact subject label.
  const own=[...Object.values(record.params??{}).filter(v=>String(v).length<=200),...Object.values(record.locales??{}).map(l=>l.title??'')].join(' ');
  const form=[templateTitle,own,...(record.search_aliases??[])].join(' ').toLowerCase();
  const modifiers=[form,...(record.tags??[])].join(' ');
  const formatFits=(!tokens.includes('guide') || /guide|tutorial|step.by.step|how.to|instruction|tips/.test(form))
    && (!tokens.includes('packaging') || /packag|label|box|brand.identity/.test(form))
    && (!tokens.includes('map') || /\bmaps?\b|地图/.test(form))
    && (!tokens.includes('infographic') || /infographic|diagram|structure|visual.guide|illustrated.guide/.test(form));
  const identity=subjects.some(t=>has(own,t)||has(templateTitle,t));
  const explicitStyles=tokens.filter(t=>aestheticStyles.has(t));
  const styleEvidence=[templateTitle,own,prompts.get(record.template_id??'')??''].join(' ');
  const styleFits=explicitStyles.every(t=>has(styleEvidence,t));
  const accepted=formatFits && styleFits && identity && subjects.every(t=>has(modifiers,t));
  memo.set(record,accepted);return accepted;
 };
}

/** Prefer the requested explanatory task over neighboring content on the same
 * entity. Broad tags and aliases cannot prove what an example actually depicts.
 * Stable tiering keeps adjacent results and the original-result floor intact. */
const artifactFacets = [
 {query:/\banatom(?:y|ical)\b|\bstructure\b|\bcutaway\b|\bexploded\b|结构图|解剖|剖面|爆炸图/i, evidence:/\banatom(?:y|ical)\b|\bstructure\b|\bcutaway\b|\bexploded\b|结构|解剖|剖面|爆炸/i},
 {query:/\btimeline\b|时间线|时间轴/i,evidence:/\btimeline\b|时间线|时间轴/i},
 {query:/\bcomparison\b|\bversus\b|\bvs\b|对比/i,evidence:/\bcomparison\b|\bversus\b|\bvs\b|对比/i},
 {query:/\bmap\b|地图/i,evidence:/\bmaps?\b|地图/i},
 {query:/\btutorial\b|\bstep.by.step\b|教程|步骤/i,evidence:/\btutorial\b|\bstep.by.step\b|教程|步骤/i},
];
export function makeExampleArtifactFit(query:string) {
 const facets=artifactFacets.filter(f=>f.query.test(query));
 return (record:SubjectRecord,templateTitle:string):number=>{
  if(!facets.length)return 0;
  const own=[templateTitle,...Object.values(record.locales??{}).map(l=>l.title??''),...Object.values(record.params??{}).filter(v=>String(v).length<=200)].join(' ');
  return facets.filter(f=>f.evidence.test(own)).length/facets.length;
 };
}
