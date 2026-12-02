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
vi.mock('@/lib/searchRewrite',()=>({getMultiQueryPaths:vi.fn(async()=>({rewrites:['fitness infographic','travel seoul'],decomposition:{}})),flattenPaths:()=>['fitness infographic','travel seoul']}));
import {buildSearchResults as Page} from '@/lib/searchResults.server';
import {matchToolIntent} from '@/lib/searchIndex';

import {getMultiQueryPaths} from '@/lib/searchRewrite';
it('initial thin search never waits on rewrite; expanded search still executes it',async()=>{
 vi.mocked(getMultiQueryPaths).mockClear();
 const props={params:Promise.resolve({locale:'en'}),searchParams:Promise.resolve({q:'mountain bike 3d drawing'})};
 const initial:any=await Page(props,{phase:'initial'});
 expect(getMultiQueryPaths).not.toHaveBeenCalled();
 expect(initial.props.enrichmentPending).toBe(true);
 expect(initial.props.inspirations[0].id).toContain('mountain-bike');
 const final:any=await Page(props,{phase:'expanded'});
 expect(getMultiQueryPaths).toHaveBeenCalledTimes(1);
 expect(final.props.enrichmentPending).toBe(false);
});
