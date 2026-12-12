// @vitest-environment jsdom
import {afterEach, expect, it, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {useState} from 'react';
const spies=vi.hoisted(()=>({track:vi.fn(),prefetch:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:vi.fn()})}));
vi.mock('next-intl',()=>({useTranslations:()=>Object.assign((k:string)=>(({expandingExamples:'Finding additional examples',examplesUnavailable:'Examples temporarily unavailable'} as Record<string,string>)[k]??k),{has:()=>false})}));
vi.mock('next/link',()=>({default:({children}:any)=><span>{children}</span>}));
vi.mock('@/services/useTracking',()=>({useTracking:()=>({track:spies.track})}));
vi.mock('@/lib/searchPlanClient',()=>({prefetchSearchGenerationPlan:spies.prefetch}));
vi.mock('@/app/[locale]/(static)/nano-template/[slug]/ExampleImagesGrid',()=>({default:()=> <div>example grid</div>}));
vi.mock('@/app/[locale]/(static)/nano-template/[slug]/NanoTemplateDetailClient',()=>({default:()=>null}));
vi.mock('@/app/[locale]/(static)/nano-banana-pro-prompts/PromptCard',()=>({default:()=> <div>gallery card</div>}));
vi.mock('@/app/[locale]/_components/TopicStrip',()=>({default:()=>null}));
vi.mock('@/app/[locale]/(public)/search/GenerableTemplatesSection',()=>({default:()=>{
 const [state,setState]=useState('idle');return <button onClick={()=>setState('generating')}>{state}</button>;
}}));
import SearchResultsClient, {type SearchResultsProps} from '@/app/[locale]/(public)/search/SearchResultsClient';
const initial:SearchResultsProps={query:'bike',locale:'en',enrichmentPending:true,inspirations:[],matchedTemplates:[],relatedTopics:[],galleryPrompts:[]};
const expanded={...initial,enrichmentPending:false,inspirations:[{id:'bike',template_id:'test',asset:{image_url:'https://example.com/bike.png',preview_image_url:'https://example.com/bike.png'}}]};
const response=(value:any)=>({ok:true,json:async()=>value});
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.clearAllMocks();});
it('renders initial content without waiting and preserves active generation when results arrive',async()=>{
 let finish!:(v:any)=>void;vi.stubGlobal('fetch',vi.fn(()=>new Promise(r=>finish=r)));
 render(<SearchResultsClient {...initial}/>);
 expect(screen.getByRole('status').textContent).toContain('Finding');
 expect(spies.track).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('idle'));
 await act(async()=>finish(response(expanded)));
 expect(screen.getByText('example grid')).toBeTruthy();expect(screen.getByText('generating')).toBeTruthy();
 expect(screen.queryByRole('status')).toBeNull();expect(spies.track).toHaveBeenCalledTimes(1);
});
it('ignores an older response after the query changes',async()=>{
 const requests:Array<(v:any)=>void>=[];vi.stubGlobal('fetch',vi.fn(()=>new Promise(r=>requests.push(r))));
 const view=render(<SearchResultsClient {...initial}/>);
 view.rerender(<SearchResultsClient {...initial} query="jupiter"/>);
 await act(async()=>requests[0](response(expanded)));
 expect(screen.queryByText('example grid')).toBeNull();
 await act(async()=>requests[1](response({...initial,query:'jupiter',enrichmentPending:false})));
 expect(screen.queryByRole('status')).toBeNull();
});
it('keeps original results on enrichment failure without recording false no-result events',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('offline')));
 await act(async()=>{render(<SearchResultsClient {...expanded} enrichmentPending/>);});
 expect(screen.getByText('example grid')).toBeTruthy();expect(screen.getByRole('status').textContent).toContain('unavailable');
 expect(spies.track).not.toHaveBeenCalled();
});

it('keeps template examples before a separate gallery section',()=>{
 render(<SearchResultsClient {...expanded} galleryPrompts={[{id:1,title:'Gallery',description:'',prompt:'',imageURL:'/test.jpg',tags:[]}]}/>);
 const example=screen.getByText('example grid');
 const gallery=screen.getByRole('region',{name:'Gallery prompts'});
 expect(gallery.contains(example)).toBe(false);
 expect(example.compareDocumentPosition(gallery)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(screen.getByText('gallery card')).toBeTruthy();
});
