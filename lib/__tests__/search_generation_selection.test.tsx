// @vitest-environment jsdom
import React from 'react';
import {buildNanoH1} from '@/lib/templateDisplayName';
import {beforeEach,afterEach, describe, expect, it, vi} from 'vitest';
import {render, screen, fireEvent, waitFor, cleanup, act} from '@testing-library/react';
const mock = vi.hoisted(()=>({plan:vi.fn(),batch:vi.fn(),profile:vi.fn(),set:vi.fn(),track:vi.fn(),user:{non_expiring_credits:100}}));
vi.mock('@/lib/searchPlanClient',()=>({getSearchGenerationPlan:mock.plan}));
vi.mock('next-intl',()=>({useTranslations:()=>Object.assign((key:string)=>key,{has:()=>false})}));
vi.mock('@/services/useAuthContinuation',()=>({useAuthContinuation:()=>vi.fn()}));
vi.mock('jotai',()=>({useAtom:()=>[mock.user,mock.set],useSetAtom:()=>mock.set}));
vi.mock('@/app/atoms/atoms',()=>({drawerAtom:0,userAtom:1,modalAtom:2,topUpContextAtom:3}));
vi.mock('@/app/[locale]/_components/CdnImage',()=>({toCdnUrl:(x:string)=>x}));
vi.mock('@/lib/nano_pure',()=>({toSlug:(x:string)=>x}));
vi.mock('@/services/auth',()=>({authService:{getProfile:mock.profile}}));
vi.mock('@/services/searchGenerationBatch',()=>({runSearchGenerationBatch:mock.batch}));
vi.mock('@/services/useTracking',()=>({useTracking:()=>({track:mock.track})}));
vi.mock('next/link',()=>({default:({children,...props}:any)=><a {...props}>{children}</a>}));
vi.mock('@/app/[locale]/(public)/search/SearchMaterialBatch',()=>({default:({directions,onClose}:any)=><div role="dialog"><p>Batch settings: {directions.map((d:any)=>d.template_id).join(',')}</p><button onClick={onClose}>Close batch</button></div>}));
import Section from '@/app/[locale]/(public)/search/GenerableTemplatesSection';
const directions=Array.from({length:5},(_,i)=>({template_id:`template-${i}`,title:`Option ${i}`,params:{topic:'dumbbell'},confidence:.9,reason:'A useful direction'}));
const plan={status:'ready',directions,credits_per_image:5,total_credits:25};
beforeEach(()=>{vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({directions:[]})})));});
afterEach(()=>{cleanup();vi.clearAllMocks();vi.unstubAllGlobals();});
describe('selectable search generation cards',()=>{
 it('shows a loading heading without generation controls, then caps cards at four',async()=>{
   let resolve!:(p:any)=>void;
   mock.plan.mockReturnValue(new Promise(r=>{resolve=r;}));
   const {container}=render(<Section query="dumbbell" locale="en"/>);
   expect(screen.getByRole('heading',{name:'Generate “dumbbell” yourself'})).toBeTruthy();
   expect(screen.getAllByRole('status').some(s=>s.textContent==='Matching templates…')).toBe(true);
   expect(screen.queryByRole('button')).toBeNull();
   expect(screen.queryByRole('checkbox')).toBeNull();
   expect(screen.queryByText(/Total:/)).toBeNull();
   await act(async()=>resolve(plan));
   expect(screen.queryByRole('status')).toBeNull();
   expect(screen.getAllByRole('checkbox')).toHaveLength(4);
   expect(screen.queryByText('Option 4')).toBeNull();
 });
 it('disables an empty selection, preserves choices on rerender, and selects a new plan',async()=>{
   mock.plan.mockResolvedValue(plan);
   const view=render(<Section query="first" locale="en"/>);
   const boxes=await screen.findAllByRole('checkbox');boxes.forEach(box=>fireEvent.click(box));
   expect(screen.getByText(/Total: 0/)).toBeTruthy();
   expect((screen.getByRole('button',{name:/Generate yourself/}) as HTMLButtonElement).disabled).toBe(true);
   view.rerender(<Section query="first" locale="en"/>);
   expect(screen.getAllByRole('checkbox').every(box=>!(box as HTMLInputElement).checked)).toBe(true);
   mock.plan.mockResolvedValue({...plan,directions:directions.slice(0,2)});
   view.rerender(<Section query="next" locale="en"/>);
   await waitFor(()=>expect(screen.getAllByRole('checkbox')).toHaveLength(2));
   expect(screen.getAllByRole('checkbox').every(box=>(box as HTMLInputElement).checked)).toBe(true);
   expect(screen.getByText(/Total: 10/)).toBeTruthy();
 });
 it.each([{status:'no_match',directions:[]},{status:'unavailable',directions:[]}])('hides empty and failed plans',async p=>{
   mock.plan.mockResolvedValue(p);
   const {container}=render(<Section query="dumbbell" locale="en"/>);
   await act(async()=>{});
   expect(container.innerHTML).toBe('');
 });
 it('keeps customization and material actions separate with query-derived parameters',async()=>{
   mock.plan.mockResolvedValue({...plan,directions:[{...directions[0],params:{product:'坚果包装',style:'简约 & 自然'}}]});
   render(<Section query="坚果包装" locale="zh"/>);
   const link=await screen.findByRole('link',{name:/Option 0/});
   const url=new URL(link.getAttribute('href')!, 'https://example.com');
   expect(url.pathname).toBe('/zh/nano-template/template-0');
   expect(url.searchParams.get('product')).toBe('坚果包装');
   expect(url.searchParams.get('style')).toBe('简约 & 自然');
   expect(url.hash).toBe('#reproduce');
   expect(link.className).toContain('after:inset-0');
   expect(screen.queryByRole('button',{name:/用我的素材制作/})).toBeNull();
   const box=screen.getByRole('checkbox');
   expect(link.contains(box)).toBe(false);
   fireEvent.click(box);
   expect((box as HTMLInputElement).checked).toBe(false);
   expect(link.getAttribute('href')).toContain('product=');
 });
 it('opens selected batch settings without charging or a browser confirmation',async()=>{
   mock.plan.mockResolvedValue(plan);vi.spyOn(window,'confirm').mockReturnValue(true);
   render(<Section query="dumbbell" locale="en"/>);
   const boxes=await screen.findAllByRole('checkbox');
   fireEvent.click(boxes[0]);fireEvent.click(boxes[2]);
   expect(screen.getByText(/Total: 10/)).toBeTruthy();
   fireEvent.click(screen.getByRole('button',{name:/Generate yourself/}));
   expect(screen.getByRole('dialog').textContent).toContain('template-1,template-3');
   expect(mock.batch).not.toHaveBeenCalled();expect(window.confirm).not.toHaveBeenCalled();
 });

});

describe('template display names',()=>{
 it.each([
 ['Nano Banana Prompt: Food Packaging | Curify AI','Food Packaging'],
 ['Nano Banana 提示词:食品包装设计生成器 | Curify AI','食品包装设计生成器'],
 ['Nano Banana 提示詞：食品包裝 | Curify Studio','食品包裝'],
 ['Character Expression Sheet | Curify AI | Curify Studio','Character Expression Sheet'],
 ['Nano Banana Sculpture','Nano Banana Sculpture'],
 ])('cleans presentation decorations: %s',(title,expected)=>expect(buildNanoH1(title,'Template')).toBe(expected));
});

it('appends late web references without reselecting templates the user unchecked',async()=>{
 let resolveWeb!:(value:unknown)=>void;
 vi.stubGlobal('fetch',vi.fn(()=>new Promise(resolve=>{resolveWeb=resolve;})));
 mock.plan.mockResolvedValue(plan);
 render(<Section query="sneaker design" locale="en"/>);
 const boxes=await screen.findAllByRole('checkbox');boxes.forEach(box=>fireEvent.click(box));
 expect(screen.getByText(/Total: 0/)).toBeTruthy();
 await act(async()=>resolveWeb({ok:true,json:async()=>({directions:[{template_id:'web-reference-1',kind:'web_reference',title:'Shoe reference',params:{},confidence:1,reason:'',source_url:'https://example.com/shoe',reference_image_url:'/api/search-reference-image?token=test'}]})}));
 expect(screen.getAllByRole('checkbox')).toHaveLength(5);
 expect(screen.getAllByRole('checkbox').every(box=>!(box as HTMLInputElement).checked)).toBe(true);
 fireEvent.click(screen.getByRole('checkbox',{name:'Select Shoe reference'}));
 expect(screen.getByText(/Total: 5/)).toBeTruthy();
});

it('shows verified stream cards before done and preserves choices while later candidates arrive',async()=>{
 const {TextEncoder,TextDecoder}=await import('node:util');vi.stubGlobal('TextEncoder',TextEncoder);vi.stubGlobal('TextDecoder',TextDecoder);
 let controller!:ReadableStreamDefaultController<Uint8Array>;
 const response=new Response(new ReadableStream({start(c){controller=c;}}),{headers:{'content-type':'application/x-ndjson'}});
 vi.stubGlobal('fetch',vi.fn(async()=>response));mock.plan.mockResolvedValue({...plan,directions:directions.slice(0,1)});
 render(<Section query="streaming" locale="en"/>);await screen.findByRole('checkbox',{name:'Select Option 0'});
 const send=(event:any)=>controller.enqueue(new TextEncoder().encode(JSON.stringify(event)+'\n'));
 const web=(i:number)=>({kind:'web_reference',template_id:'web-'+i,title:'Reference '+i,params:{},confidence:1,reason:'',source_url:'https://example.com/'+i,reference_image_url:'/api/search-reference-image?token=test'});
 await act(async()=>send({type:'reference',direction:web(1)}));
 expect(screen.getByText('Finding web references…')).toBeTruthy();
 fireEvent.click(screen.getByRole('checkbox',{name:'Select Reference 1'}));fireEvent.click(screen.getByRole('checkbox',{name:'Select Option 0'}));
 expect(screen.getByText(/Total: 5/)).toBeTruthy();
 await act(async()=>{for(let i=2;i<=7;i++)send({type:'reference',direction:web(i)});send({type:'reference',direction:web(1)});});
 expect(screen.getAllByRole('checkbox')).toHaveLength(5);
 expect((screen.getByRole('checkbox',{name:'Select Reference 1'}) as HTMLInputElement).checked).toBe(true);
 expect((screen.getByRole('checkbox',{name:'Select Option 0'}) as HTMLInputElement).checked).toBe(false);
 expect(screen.getByText(/Total: 5/)).toBeTruthy();
 await act(async()=>{send({type:'done'});controller.close();});expect(screen.queryByText('Finding web references…')).toBeNull();
});
it('keeps an early selected reference when templates arrive and retains it after a late stream error',async()=>{
 const {TextEncoder,TextDecoder}=await import('node:util');vi.stubGlobal('TextEncoder',TextEncoder);vi.stubGlobal('TextDecoder',TextDecoder);
 let controller!:ReadableStreamDefaultController<Uint8Array>;let resolvePlan!:(p:any)=>void;
 mock.plan.mockReturnValue(new Promise(r=>resolvePlan=r));
 vi.stubGlobal('fetch',vi.fn(async()=>new Response(new ReadableStream({start(c){controller=c;}}),{headers:{'content-type':'application/x-ndjson'}})));
 render(<Section query="early references" locale="en"/>);await act(async()=>{});
 const send=(e:any)=>controller.enqueue(new TextEncoder().encode(JSON.stringify(e)+'\n'));
 await act(async()=>{for(let i=1;i<=5;i++)send({type:'reference',direction:{kind:'web_reference',template_id:'early-'+i,title:'Early '+i,params:{},confidence:1,reason:'',source_url:'https://example.com/'+i,reference_image_url:'/api/search-reference-image?token=test'}});});
 fireEvent.click(screen.getByRole('checkbox',{name:'Select Early 5'}));
 await act(async()=>resolvePlan(plan));expect(screen.getAllByRole('checkbox')).toHaveLength(5);
 expect((screen.getByRole('checkbox',{name:'Select Early 5'})as HTMLInputElement).checked).toBe(true);
 expect(screen.getByText(/Total: 25/)).toBeTruthy();
 await act(async()=>send({type:'error',reason:'late_failure'}));
 expect(screen.getByRole('checkbox',{name:'Select Early 5'})).toBeTruthy();expect(screen.queryByText('Finding web references…')).toBeNull();
});
it('shows incoming progress while template matching remains independently pending',async()=>{
 const {TextEncoder,TextDecoder}=await import('node:util');vi.stubGlobal('TextEncoder',TextEncoder);vi.stubGlobal('TextDecoder',TextDecoder);
 let controller!:ReadableStreamDefaultController<Uint8Array>;
 mock.plan.mockReturnValue(new Promise(()=>{}));
 vi.stubGlobal('fetch',vi.fn(async()=>new Response(new ReadableStream({start(c){controller=c}}),{headers:{'content-type':'application/x-ndjson'}})));
 render(<Section query="progress" locale="en"/>);await act(async()=>{});
 await act(async()=>controller.enqueue(new TextEncoder().encode(JSON.stringify({type:'progress',progress:{stage:'reviewing',pages:3,images:2,reviewed:1,approved:1}})+'\n')));
 expect(screen.getByText('reviewingReferences')).toBeTruthy();
 expect(screen.getByText('Matching templates…')).toBeTruthy();
 expect(screen.getByText('referenceProgress')).toBeTruthy();
 await act(async()=>{controller.enqueue(new TextEncoder().encode('{"type":"done"}\n'));controller.close()});
 expect(screen.queryByText('reviewingReferences')).toBeNull();expect(screen.getByText('Matching templates…')).toBeTruthy();
});

it('does not preselect or charge pending-upload directions',async()=>{
 mock.plan.mockResolvedValue({...plan,directions:[{...directions[0],input_pending:true}]});
 render(<Section query="my product" locale="en"/>);
 const box=await screen.findByRole('checkbox');
 expect((box as HTMLInputElement).disabled).toBe(false);
 expect((box as HTMLInputElement).checked).toBe(false);
 expect(screen.getByText(/Total: 0/)).toBeTruthy();
 fireEvent.click(box);expect(screen.getByText(/Total: 5/)).toBeTruthy();
});

it('quotes the selected Eastwood template and web reference separately from the single-card action',async()=>{
  mock.plan.mockResolvedValue({...plan,directions:[{...directions[0],params:{celebrity_name:'Clint Eastwood'}}]});
  const web={kind:'web_reference',template_id:'web-eastwood',title:'Eastwood photo book',params:{},source_url:'https://example.com',reference_image_url:'/api/search-reference-image?token=test'};
  vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({directions:[web]})})));
  render(<Section query="clint eastwood" locale="en"/>);
  const box=await screen.findByRole('checkbox',{name:'Select Eastwood photo book'});
  expect(screen.getByRole('button',{name:/Use this reference only · 5 credits/})).toBeTruthy();
  fireEvent.click(box);
  expect(screen.getByRole('button',{name:/Generate yourself · 2 images · 10 credits/})).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Review selected · 2 images · 10 credits'}));
  expect(screen.getByRole('dialog').textContent).toContain('template-0,web-eastwood');
  expect(mock.batch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Close batch'));
  fireEvent.click(box);
  expect(screen.queryByRole('button',{name:/Review selected/})).toBeNull();
  expect(screen.getByRole('button',{name:/Generate yourself · 1 image · 5 credits/})).toBeTruthy();
});
