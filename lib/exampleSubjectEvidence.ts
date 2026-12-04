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
