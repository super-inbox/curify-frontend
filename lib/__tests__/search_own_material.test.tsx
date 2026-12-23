// @vitest-environment jsdom
import React from 'react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup,act} from '@testing-library/react';
import {atom,createStore,Provider} from 'jotai';
vi.mock('@/app/atoms/atoms',async()=>{const {atom}=await import('jotai');return {userAtom:atom(null),drawerAtom:atom(null),modalAtom:atom(null),topUpContextAtom:atom(null)};});
const mock=vi.hoisted(()=>({generate:vi.fn(),poll:vi.fn(),profile:vi.fn(),track:vi.fn(),cap:vi.fn()}));
vi.mock('@/services/searchOwnMaterial',()=>({generateWithOwnMaterial:mock.generate}));
vi.mock('@/services/pollNanoResult',()=>({pollNanoResult:mock.poll}));
vi.mock('@/services/auth',()=>({authService:{getProfile:mock.profile}}));
vi.mock('@/services/freeformGenerate',()=>({freeformGenerateService:{capabilities:mock.cap}}));
vi.mock('@/services/useTracking',()=>({useTracking:()=>({track:mock.track})}));
vi.mock('@/lib/awaitingCredits',()=>({navigateToAwaitingCredits:()=>false}));
vi.mock('@/app/[locale]/_components/CdnImage',()=>({toCdnUrl:(s:string)=>s}));
vi.mock('@/app/[locale]/_components/ReferenceImageUpload',()=>({default:({onChange,onPreviewChange,value}:any)=><button onClick={()=>{onChange('subject-path');onPreviewChange('blob:preview');}}>Upload subject {value}</button>}));
import {userAtom,modalAtom} from '@/app/atoms/atoms';
import Surface from '@/app/[locale]/(public)/search/SearchOwnMaterial';
let store:ReturnType<typeof createStore>;
const direction:any={kind:'web_reference',template_id:'ref-1',title:'A visual reference',reference_image_url:'/reference.jpg',source_url:'https://example.com',params:{}};
beforeEach(()=>{URL.revokeObjectURL=vi.fn();vi.clearAllMocks();store=createStore();store.set(userAtom,{non_expiring_credits:20} as any);mock.cap.mockResolvedValue({subject_and_style:true,credits_per_image:5});mock.profile.mockResolvedValue({non_expiring_credits:20});mock.generate.mockResolvedValue({success:true,project_id:'p1'});mock.poll.mockResolvedValue('/result.jpg');});
afterEach(cleanup);
function mount(){return render(<Provider store={store}><Surface direction={direction} query="my shoe ad" locale="en" onClose={()=>{}}/></Provider>);}
async function review(){await screen.findByText('What would you like to make?');fireEvent.click(screen.getByText('Upload subject'));await screen.findByText('1 image · 5 credits');}
it('allows a subject and shows a single explicit quote; rapid double click creates only one project',async()=>{
 mount();await screen.findByText('What would you like to make?');

 await review();expect(screen.getByText('1 image · 5 credits')).toBeTruthy();
 const button=screen.getByRole('button',{name:'Generate · 5 credits'});fireEvent.click(button);fireEvent.click(button);
 await screen.findByAltText('Your generated result');expect(mock.generate).toHaveBeenCalledTimes(1);
 expect(mock.track.mock.calls.some(([v])=>v.contentId.includes('::accepted::'))).toBe(true);
});
it('preserves subject and settings while top-up is open, then allows one explicit retry',async()=>{
 mock.profile.mockResolvedValueOnce({non_expiring_credits:0}).mockResolvedValue({non_expiring_credits:20});
 mount();await review();fireEvent.click(screen.getByRole('button',{name:'Generate · 5 credits'}));
 await waitFor(()=>expect(store.get(modalAtom)).toBe('topup'));expect(mock.generate).not.toHaveBeenCalled();
 act(()=>store.set(modalAtom,null));expect(screen.getAllByText('my shoe ad').length).toBeGreaterThan(0);
 fireEvent.click(screen.getByRole('button',{name:'Generate · 5 credits'}));await screen.findByAltText('Your generated result');
 expect(mock.generate).toHaveBeenCalledWith(expect.objectContaining({subject:'subject-path',brief:'my shoe ad'}));
});
it('polls the accepted project again after timeout, rather than creating a duplicate',async()=>{
 mock.poll.mockRejectedValueOnce(new Error('Still processing')).mockResolvedValue('/result.jpg');
 mount();await review();fireEvent.click(screen.getByRole('button',{name:'Generate · 5 credits'}));
 await screen.findByText('Still processing');fireEvent.click(screen.getByRole('button',{name:/Check progress/}));
 await screen.findByAltText('Your generated result');expect(mock.generate).toHaveBeenCalledTimes(1);expect(mock.poll).toHaveBeenCalledTimes(2);
});

it('generates a parameter-only template directly with an inline quote, without a review step',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({requiresImage:false,parameters:[{name:'character',label:'Character'}],credits:5})})));
 try {
  render(<Provider store={store}><Surface direction={{...direction,kind:'template',params:{character:'Jensen Huang'}}} query="Jensen Huang" locale="en" onClose={()=>{}}/></Provider>);
  const reviewButton=await screen.findByRole('button',{name:'Generate · 5 credits'});
  await waitFor(()=>expect((reviewButton as HTMLButtonElement).disabled).toBe(false));
  expect(screen.queryByRole('button',{name:'From an idea'})).toBeNull();
  expect(screen.queryByRole('button',{name:/Review settings/})).toBeNull();
  expect(screen.getByText('1 image · 5 credits')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Generate · 5 credits'}));
  await screen.findByAltText('Your generated result');
  expect(mock.generate).toHaveBeenCalledWith(expect.objectContaining({subject:undefined,params:{character:'Jensen Huang'}}));
 } finally {vi.unstubAllGlobals();}
});

it('allows one reference without a subject and sends the edited brief and style choices',async()=>{
 render(<Provider store={store}><Surface direction={direction} query="clint eastwood" locale="en" onClose={()=>{}}/></Provider>);
 const button=await screen.findByRole('button',{name:'Generate · 5 credits'});
 expect((button as HTMLButtonElement).disabled).toBe(false);
 fireEvent.change(screen.getByRole('textbox'),{target:{value:'Clint Eastwood film poster'}});
 fireEvent.click(screen.getByLabelText('lighting'));
 fireEvent.click(button);
 await screen.findByAltText('Your generated result');
 expect(mock.generate).toHaveBeenCalledTimes(1);
 expect(mock.generate).toHaveBeenCalledWith(expect.objectContaining({requiresImage:false,subject:undefined,brief:'Clint Eastwood film poster',styleParts:['composition'],quotedCredits:5}));
});
