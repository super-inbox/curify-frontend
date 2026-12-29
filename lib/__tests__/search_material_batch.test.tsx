// @vitest-environment jsdom
import React from 'react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup,act} from '@testing-library/react';
import {createStore,Provider} from 'jotai';
vi.mock('@/app/atoms/atoms',async()=>{const {atom}=await import('jotai');return {userAtom:atom(null),drawerAtom:atom(null),modalAtom:atom(null),topUpContextAtom:atom(null)};});
const mock=vi.hoisted(()=>({handoff:vi.fn(),profile:vi.fn(),track:vi.fn(),cap:vi.fn()}));
vi.mock('@/lib/workspaceStudio',async importOriginal=>({...await importOriginal<typeof import('@/lib/workspaceStudio')>(),openWorkspaceStudio:mock.handoff}));
vi.mock('@/services/auth',()=>({authService:{getProfile:mock.profile}}));
vi.mock('@/services/freeformGenerate',()=>({freeformGenerateService:{capabilities:mock.cap}}));
vi.mock('@/services/useTracking',()=>({useTracking:()=>({track:mock.track})}));
vi.mock('@/app/[locale]/_components/ReferenceImageUpload',()=>({default:({onChange,onPreviewChange}:any)=><button onClick={()=>{onChange('subject-path');onPreviewChange('blob:preview')}}>Upload subject</button>}));
import {userAtom,modalAtom,topUpContextAtom,drawerAtom} from '@/app/atoms/atoms';
import Surface from '@/app/[locale]/(public)/search/SearchMaterialBatch';
let store:ReturnType<typeof createStore>;
const directions:any[]=[{kind:'template',template_id:'template-1',title:'Packaging',params:{product:'snacks'}},{kind:'web_reference',template_id:'web-1',title:'Web reference',params:{},prompt:'snack packaging'}];
beforeEach(()=>{vi.resetAllMocks();URL.revokeObjectURL=vi.fn();store=createStore();store.set(userAtom,{non_expiring_credits:20} as any);mock.cap.mockResolvedValue({subject_and_style:true,credits_per_image:5});mock.profile.mockResolvedValue({non_expiring_credits:20});vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({requiresImage:false,parameters:[{name:'product'}],credits:5})})));});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
function mount(){render(<Provider store={store}><Surface directions={directions} query="snack package" locale="en" onClose={()=>{}}/></Provider>)}
async function generateButton(){const button=await screen.findByRole('button',{name:'Generate 2 images · 10 credits'});await waitFor(()=>expect((button as HTMLButtonElement).disabled).toBe(false));return button;}
it('allows a mixed batch without upload and submits only once on double click',async()=>{
 mount();const button=await generateButton();
 expect(screen.getByText(/Total: 2 images · 10 credits/)).toBeTruthy();
 expect(screen.getByText(/Each creates a separate image/)).toBeTruthy();
 fireEvent.click(button);fireEvent.click(button);
 await waitFor(()=>expect(mock.handoff).toHaveBeenCalledTimes(1));
 expect(mock.handoff).toHaveBeenCalledWith('en',expect.objectContaining({mode:'execute',subject:undefined,tasks:[
   expect.objectContaining({kind:'template',params:{product:'snacks'}}),
   expect.objectContaining({kind:'web',prompt:'snack package'})
 ]}));
 expect(mock.cap).not.toHaveBeenCalled();
});
it('reuses one uploaded subject for every selected effect',async()=>{
 mount();await generateButton();fireEvent.click(screen.getByRole('button',{name:'Upload subject'}));fireEvent.click(await generateButton());
 await waitFor(()=>expect(mock.handoff).toHaveBeenCalledTimes(1));
 expect(mock.handoff.mock.calls[0][1]).toMatchObject({subject:'subject-path',tasks:[{kind:'template'},{kind:'web'}]});
});
it('checks mixed-batch capability before creating any paid project',async()=>{
 mock.cap.mockResolvedValue({subject_and_style:false,credits_per_image:5});mount();await generateButton();fireEvent.click(screen.getByRole('button',{name:'Upload subject'}));fireEvent.click(await generateButton());
 await screen.findByRole('alert');expect(mock.handoff).not.toHaveBeenCalled();
});
it('preserves uploaded material through top-up and quotes the entire selection',async()=>{
 mock.profile.mockResolvedValueOnce({non_expiring_credits:0}).mockResolvedValue({non_expiring_credits:20});mount();await generateButton();fireEvent.click(screen.getByRole('button',{name:'Upload subject'}));fireEvent.click(await generateButton());
 await waitFor(()=>expect(store.get(modalAtom)).toBe('topup'));expect(store.get(topUpContextAtom)).toMatchObject({required:10});expect(mock.handoff).not.toHaveBeenCalled();
 act(()=>store.set(modalAtom,null));fireEvent.click(await generateButton());await waitFor(()=>expect(mock.handoff).toHaveBeenCalledTimes(1));expect(mock.handoff.mock.calls[0][1].subject).toBe('subject-path');
});
it('requires an upload only when a selected template requires it',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({requiresImage:true,parameters:[],credits:5})})));
 mount();const button=await screen.findByRole('button',{name:'Generate 2 images · 10 credits'});expect((button as HTMLButtonElement).disabled).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'Upload subject'}));await waitFor(()=>expect((button as HTMLButtonElement).disabled).toBe(false));
});

it('keeps parameters visible before the upload and carries edits into Workspace',async()=>{
 mount();await generateButton();
 const product=screen.getByRole('textbox',{name:'product'});
 expect(product.closest('details')).toBeNull();
 expect(product.compareDocumentPosition(screen.getByRole('button',{name:'Upload subject'})) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 fireEvent.change(product,{target:{value:'coffee'}});
 fireEvent.click(await generateButton());
 await waitFor(()=>expect(mock.handoff).toHaveBeenCalledTimes(1));
 expect(mock.handoff.mock.calls[0][1].tasks[0].params.product).toBe('coffee');
});

it('preserves an edited bilingual learning-card task across sign-in and requires explicit confirmation',async()=>{
 store.set(userAtom,null);
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({requiresImage:false,parameters:[{name:'topic_name'},{name:'language_pair'}],credits:5})})));
 render(<Provider store={store}><Surface directions={[{kind:'template',template_id:'template-vocabulary',title:'Bilingual vocabulary cards',params:{topic_name:'weather',language_pair:'en-zh'}} as any]} query="English Chinese weather cards" locale="en" onClose={()=>{}}/></Provider>);
 const button=await screen.findByRole('button',{name:'Generate 1 image · 5 credits'});
 await waitFor(()=>expect((button as HTMLButtonElement).disabled).toBe(false));
 fireEvent.change(screen.getByRole('textbox',{name:'topic_name'}),{target:{value:'weather and seasons'}});
 fireEvent.click(button);expect(store.get(drawerAtom)).toBe('signin');expect(mock.handoff).not.toHaveBeenCalled();
 act(()=>{store.set(userAtom,{non_expiring_credits:20} as any);store.set(drawerAtom,null)});
 expect(screen.getByRole('textbox',{name:'topic_name'})).toHaveProperty('value','weather and seasons');
 expect(mock.handoff).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Generate 1 image · 5 credits'}));
 await waitFor(()=>expect(mock.handoff).toHaveBeenCalledTimes(1));
 expect(mock.handoff).toHaveBeenCalledWith('en',expect.objectContaining({source:'search',title:'English Chinese weather cards',tasks:[expect.objectContaining({params:{topic_name:'weather and seasons',language_pair:'en-zh'}})]}));
});

it('shows one price per output and identifies the template requiring upload',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({requiresImage:true,parameters:[],credits:5})})));
 mount();
 const template=(await screen.findByText('1. Template · 1 image · 5 credits')).closest('section');
 expect(screen.getByText('Subject image required for this template.').closest('section')).toBe(template);
 expect(screen.getByText('2. Web reference · 1 image · 5 credits').closest('section')).not.toBe(template);
});
it('distinguishes two web previews even with identical titles and preserves the quote after a failed preview',async()=>{
 const items=['a','b'].map(id=>({...directions[1],template_id:id,reference_image_url:'/api/search-reference-image?token='+id}));
 render(<Provider store={store}><Surface directions={items} query="clint eastwood" locale="zh" onClose={()=>{}}/></Provider>);
 const button=await screen.findByRole('button',{name:'生成 2 张 · 10 积分'});
 const images=screen.getAllByRole('presentation');
 expect(images.map(img=>img.getAttribute('src'))).toEqual(items.map(d=>d.reference_image_url));
 fireEvent.error(images[0]);
 expect(screen.getByText('1. 网页参考 · 1 张 · 5 积分')).toBeTruthy();
 expect((button as HTMLButtonElement).disabled).toBe(false);
});
