import {it,vi,expect} from 'vitest';
import fs from 'node:fs';
vi.mock('next/headers',()=>({headers:async()=>new Headers({'user-agent':'local-review'})}));
vi.mock('next/navigation',()=>({redirect:(s:string)=>{throw Error('REDIRECT '+s)}}));
vi.mock('next-intl/server',()=>({getTranslations:async(arg:any)=>{
 const locale=arg?.locale||'en';let d:any=JSON.parse(fs.readFileSync(`${process.cwd()}/messages/${locale}/nano.json`,'utf8'));
 const fn:any=(k:string)=>k.split('.').reduce((o:any,p:string)=>o?.[p],d)??k;fn.has=(k:string)=>k.split('.').reduce((o:any,p:string)=>o?.[p],d)!=null;fn.raw=fn;return fn;
}}));
vi.mock('@/services/nanoPrompts',()=>({nanoPromptsService:{listByTag:async()=>[],getByTag:async()=>[],getNanoPromptsByTag:async()=>[]}}));
vi.mock('@/app/[locale]/(public)/search/SearchResultsClient',()=>({default:()=>null}));
vi.mock('@/lib/searchRewrite',()=>({getMultiQueryPaths:async()=>{await new Promise(r=>setTimeout(r,Number(process.env.SEARCH_BENCH_DELAY||0)));return {rewrites:['fitness infographic','travel seoul'],decomposition:{}}},flattenPaths:()=>['fitness infographic','travel seoul']}));
import Page from '@/app/[locale]/(public)/search/page';

const page = async(q:string):Promise<any> => Page({params:Promise.resolve({locale:'en'}),searchParams:Promise.resolve({q})});

it.skipIf(!process.env.SEARCH_BENCH_OUTPUT)('benchmarks identical public queries', async () => {
 const stage=process.env.SEARCH_BENCH_STAGE||'before'; const rows=[];
 for(let round=0;round<3;round++) for(const q of ['mountain bike 3d drawing','Jupiter structure diagram','秘鲁太阳神印蒂 人物档案']) {
  const start=performance.now(); const result=await page(q); const initial_ms=performance.now()-start;
  let expanded=result, expanded_ms=initial_ms;
  if(stage==='after') {
    const {buildSearchResults}=await import(/* @vite-ignore */ '../searchResults.server' + '.tsx');
    const t=performance.now();expanded=await buildSearchResults({params:Promise.resolve({locale:'en'}),searchParams:Promise.resolve({q})},{phase:'expanded'});expanded_ms=performance.now()-t;
  }
  rows.push({q,round,initial_ms,expanded_ms,ids:expanded.props.inspirations.map((r:any)=>r.id),templates:expanded.props.matchedTemplates.map((r:any)=>r.template_id)});
 }
 fs.writeFileSync(process.env.SEARCH_BENCH_OUTPUT!,JSON.stringify(rows,null,2));console.log(rows.map(r=>({q:r.q,round:r.round,initial:r.initial_ms,expanded:r.expanded_ms})));
},60000);
