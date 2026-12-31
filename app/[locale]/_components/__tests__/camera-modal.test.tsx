import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Provider, createStore } from 'jotai';
import { modalAtom, createJobContextAtom, userAtom } from '@/app/atoms/atoms';
import {MATERIAL_KEY} from '@/lib/material-video';
import {VideoMaterialEntryV2 as VideoMaterialEntry} from '../VideoMaterialEntry';
import RoutedCreateNewModal,{CreateNewModalV2 as CreateNewModal} from '../../(static)/tools/CreateNewModal';
import RoutedVideoMaterialEntry from '../VideoMaterialEntry';
import {assignVideoTask} from '@/lib/video-task-experiment';
const mocks = vi.hoisted(() => ({ replace: vi.fn(), upload: vi.fn(), create: vi.fn(), estimate: vi.fn(), track: vi.fn(), fileCallbacks: null as any, metadata: vi.fn(), youtube: vi.fn() }));
vi.mock('next-intl', () => ({ useLocale: () => 'en' }));
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: mocks.replace }) }));
vi.mock('@/services/video', () => ({ videoService: { uploadVideo: mocks.upload, getYoutubeMetadata: mocks.metadata, uploadYoutubeVideo: mocks.youtube } }));
vi.mock('@/services/projects', () => ({ projectService: { createProject: mocks.create, estimateFee: mocks.estimate } }));
vi.mock('@/services/auth', () => ({ authService: {getProfile:vi.fn().mockResolvedValue({})} }));
vi.mock('@/services/useTracking', () => ({ trackEvent:vi.fn(), useTracking: () => ({ trackAction: mocks.track, track: mocks.track }) }));
vi.mock('@/services/taskTracking', () => ({ trackTaskStage: vi.fn(), rememberTaskProject: vi.fn() }));
vi.mock('../Upload', () => ({ default: (props: any) => { mocks.fileCallbacks = props; return <div>File upload</div>; } }));
vi.mock('../Modal', () => ({ default: ({ open, children }: any) => open ? <div>{children}</div> : null }));
vi.mock('../Icon', () => ({ default: () => null }));
vi.mock('../CameraVideoInput', () => ({ default: ({ onConfirm, onCancel, audio, maxSeconds }: any) => <div>Capture {String(audio)} {maxSeconds}<button onClick={() => void onConfirm({ file: new File(['webm'], 'camera-recording.webm', { type: 'video/webm' }), durationSeconds: 119.5 })}>Confirm take</button><button onClick={onCancel}>Cancel capture</button></div> }));
beforeEach(() => { sessionStorage.clear(); window.history.replaceState({}, "", "/"); mocks.upload.mockReset(); mocks.create.mockReset(); URL.createObjectURL = vi.fn(() => 'blob:recorded'); URL.revokeObjectURL = vi.fn(); });
afterEach(cleanup);
function setup(job: 'asl_translation' | 'subtitle_only' | 'video_transcript' = 'asl_translation') {
  const store = createStore(); store.set(modalAtom, 'add'); store.set(userAtom, { user_id: 999, non_expiring_credits: 100 } as any);
  store.set(createJobContextAtom, { toolId: job, slug: job, job_type: job });
  render(<Provider store={store}><CreateNewModal /></Provider>); return store;
}
it('uploads the confirmed actual MIME then opens existing settings, without creating a paid project', async () => {
  mocks.upload.mockResolvedValue({ video_id: 'test-video', blob_url: 'https://test.invalid/video.mp4' });
  const store = setup(); fireEvent.click(screen.getByText('Record video'));
  expect(screen.getByText('Capture true 120')).toBeTruthy(); expect(mocks.upload).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Confirm take')); await waitFor(() => expect(store.get(modalAtom)).toBe('setting'));
  expect(mocks.upload.mock.calls[0][0].type).toBe('video/webm'); expect(mocks.create).not.toHaveBeenCalled();
  expect(screen.getByRole('button',{name:'Translate ASL · 16 credits'})).toBeTruthy();
});
it('does not reopen settings after a late upload finishes on a closed modal', async () => {
  let resolve!: (v: any) => void; mocks.upload.mockReturnValue(new Promise(r => { resolve = r; }));
  const store = setup(); fireEvent.click(screen.getByText('Record video')); fireEvent.click(screen.getByText('Confirm take'));
  act(() => store.set(modalAtom, null)); await act(async () => resolve({ video_id: 'late', blob_url: 'https://test.invalid/late' }));
  expect(store.get(modalAtom)).toBeNull(); expect(mocks.create).not.toHaveBeenCalled();
});
it('offers the same three sources for subtitles and captures microphone audio without changing the task', () => {
 const store=setup('subtitle_only'); expect(screen.getByText('File upload')).toBeTruthy();
 expect(screen.getByRole('button',{name:'YouTube'})).toBeTruthy();
 fireEvent.click(screen.getByText('Record video')); expect(screen.getByText('Capture true 120')).toBeTruthy();
 expect(store.get(createJobContextAtom)?.job_type).toBe('subtitle_only');
 fireEvent.click(screen.getByText('Cancel capture')); expect(screen.getByText('File upload')).toBeTruthy();
});

it('defaults to English and None, updates the quote, and submits an explicit stock voice', async () => {
  mocks.upload.mockResolvedValue({video_id:'v',blob_url:'https://test.invalid/v.mp4'});
  mocks.estimate.mockResolvedValue(20);mocks.create.mockResolvedValue({project_id:'p'});
  const store=setup();fireEvent.click(screen.getByText('Record video'));
  fireEvent.click(screen.getByText('Confirm take'));await waitFor(()=>expect(store.get(modalAtom)).toBe('setting'));
  expect(screen.getByText('English')).toBeTruthy();expect(screen.getByRole('button',{name:'Translate ASL · 16 credits'})).toBeTruthy();
  expect(document.querySelector('details')?.open).toBe(false);
  expect(screen.getByText('01:59 video · 2 billed minutes')).toBeTruthy();
  fireEvent.click(screen.getByText('Female'));expect(screen.getByRole('button',{name:'Translate ASL · 20 credits'})).toBeTruthy();
  fireEvent.click(screen.getByText('Male'));expect(screen.getByRole('button',{name:'Translate ASL · 20 credits'})).toBeTruthy();
  fireEvent.click(screen.getByText('None'));expect(screen.getByRole('button',{name:'Translate ASL · 16 credits'})).toBeTruthy();
  fireEvent.click(screen.getByText('Female'));fireEvent.click(screen.getByRole('button',{name:/^Translate ASL ·/}));
  await waitFor(()=>expect(mocks.create).toHaveBeenCalledTimes(1));
  expect(mocks.create.mock.calls[0][0].job_settings).toMatchObject({target_language:'en',asl_voiceover:'female'});
  expect(mocks.estimate).toHaveBeenCalledWith(119.5,expect.objectContaining({asl_voiceover:'female'}));
});
it('does not submit a voiced task if the backend quote differs', async () => {
  mocks.upload.mockResolvedValue({video_id:'v',blob_url:'https://test.invalid/v.mp4'});mocks.estimate.mockResolvedValue(16);
  const store=setup();fireEvent.click(screen.getByText('Record video'));
  fireEvent.click(screen.getByText('Confirm take'));await waitFor(()=>expect(store.get(modalAtom)).toBe('setting'));
  fireEvent.click(screen.getByText('Male'));fireEvent.click(screen.getByRole('button',{name:/^Translate ASL ·/}));
  await waitFor(()=>expect(mocks.estimate).toHaveBeenCalled());expect(mocks.create).not.toHaveBeenCalled();
});

it('returns to the upload entry after a failed file upload and allows a new upload', async () => {
  const store = setup();
  const callbacks = mocks.fileCallbacks;
  act(() => callbacks.onPreviewReady('blob:first', new File(['x'], 'first.mp4', {type:'video/mp4'})));
  expect(screen.getByText('Uploading video...')).toBeTruthy();
  act(() => callbacks.onUploadError('Upload failed'));
  expect(screen.getByText('File upload')).toBeTruthy();
  expect(screen.queryByText('Uploading video...')).toBeNull();
  const next = mocks.fileCallbacks;
  act(() => next.onPreviewReady('blob:second', new File(['x'], 'second.mp4', {type:'video/mp4'})));
  act(() => next.onUploaded('second', 'https://test.invalid/second'));
  expect(store.get(modalAtom)).toBe('setting');
  expect(mocks.create).not.toHaveBeenCalled();
});
it('ignores a late file upload after the modal is closed', () => {
  const store = setup(); const callbacks = mocks.fileCallbacks;
  act(() => callbacks.onPreviewReady('blob:late', new File(['x'], 'late.mp4')));
  act(() => store.set(modalAtom, null));
  act(() => callbacks.onUploaded('late', 'https://test.invalid/late'));
  expect(store.get(modalAtom)).toBeNull();
  act(() => store.set(modalAtom, 'add'));
  expect(screen.getByText('File upload')).toBeTruthy();
});
it('ignores a late YouTube metadata response after closing', async () => {
  let resolve!: (value:any)=>void;
  mocks.metadata.mockReturnValue(new Promise(r=>{resolve=r;}));
  const store=setup();
  fireEvent.click(screen.getByRole('button',{name:'YouTube'}));
  fireEvent.change(screen.getByPlaceholderText('https://www.youtube.com/shorts/t84v79KXbFY'),{target:{value:'https://www.youtube.com/watch?v=example'}});
  fireEvent.click(screen.getByText('Check'));
  act(()=>store.set(modalAtom,null));
  await act(async()=>resolve({duration_seconds:90,title:'Late video'}));
  act(()=>store.set(modalAtom,'add'));
  expect(screen.queryByText('Late video')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'YouTube'}));
  expect(screen.getByText('Check')).toBeTruthy();
});

it('does not submit an uploaded video before its duration is available', () => {
  setup();const callbacks=mocks.fileCallbacks;
  act(()=>callbacks.onPreviewReady('blob:unknown',new File(['x'],'unknown.mp4')));
  act(()=>callbacks.onUploaded('unknown','https://test.invalid/unknown'));
  const button=screen.getByRole('button',{name:/^Translate ASL ·/}).closest('button');
  expect(button?.disabled).toBe(true);
  fireEvent.click(button!);expect(mocks.create).not.toHaveBeenCalled();
});

it('opens imported material in settings without a second upload or paid task, restores on refresh', async () => {
  window.history.replaceState({}, '', '/tools/asl-video-translator?material=video');
  const draft={owner:999,videoId:'imported',url:'https://test.invalid/v',seconds:9,task:'asl',createdAt:Date.now()};
  sessionStorage.setItem(MATERIAL_KEY,JSON.stringify(draft));
  const store=setup();await waitFor(()=>expect(store.get(modalAtom)).toBe('setting'));
  expect(screen.getByText('English')).toBeTruthy();expect(screen.getByRole('button',{name:'Translate ASL · 8 credits'})).toBeTruthy();
  expect(mocks.upload).not.toHaveBeenCalled();expect(mocks.create).not.toHaveBeenCalled();
  expect(sessionStorage.getItem(MATERIAL_KEY)).toBeTruthy();
  cleanup();const restored=setup();await waitFor(()=>expect(restored.get(modalAtom)).toBe('setting'));
  act(()=>restored.set(modalAtom,null));expect(sessionStorage.getItem(MATERIAL_KEY)).toBeNull();
});
it('handles a new import on the same tool route, and ignores another owner',async()=>{
  window.history.replaceState({}, '', '/tools/asl-video-translator');
  const store=setup();act(()=>store.set(modalAtom,null));
  const draft={owner:123,videoId:'same-route',url:'https://test.invalid/v',seconds:9,task:'asl',createdAt:Date.now()};
  sessionStorage.setItem(MATERIAL_KEY,JSON.stringify(draft));act(()=>window.dispatchEvent(new Event('curify-material-ready')));
  expect(store.get(modalAtom)).toBeNull();
  sessionStorage.setItem(MATERIAL_KEY,JSON.stringify({...draft,owner:999}));act(()=>window.dispatchEvent(new Event('curify-material-ready')));
  await waitFor(()=>expect(store.get(modalAtom)).toBe('setting'));expect(mocks.upload).not.toHaveBeenCalled();
});

it('creates a material-origin task from home settings and navigates directly to Magic',async()=>{
  const store=setup();act(()=>store.set(modalAtom,null));
  mocks.estimate.mockResolvedValue(8);mocks.create.mockResolvedValue({project_id:'material-home'});mocks.replace.mockClear();
  sessionStorage.setItem(MATERIAL_KEY,JSON.stringify({entry:'material',owner:999,videoId:'home-video',url:'https://test.invalid/home',seconds:9,task:'asl',createdAt:Date.now()}));
  act(()=>window.dispatchEvent(new Event('curify-material-ready')));
  await waitFor(()=>expect(store.get(modalAtom)).toBe('setting'));
  expect(mocks.create).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'Translate ASL · 8 credits'})).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:/^Translate ASL ·/}));
  await waitFor(()=>expect(mocks.replace).toHaveBeenCalledWith('/magic/material-home'));
  expect(mocks.create.mock.calls[0][0]).toMatchObject({video_id:'home-video'});
  expect(mocks.upload).not.toHaveBeenCalled();
});

it('hands a recorded sidebar video to ASL settings from the default context',async()=>{
 const store=createStore();store.set(userAtom,{user_id:999,non_expiring_credits:100} as any);
 mocks.upload.mockResolvedValue({video_id:'sidebar-video',blob_url:'videos/999/sidebar-video/source.mp4'});
 render(<Provider store={store}><VideoMaterialEntry locale="en" variant="sidebar"/><CreateNewModal/></Provider>);
 fireEvent.click(screen.getByRole('button',{name:'Start video project'}));
 fireEvent.click(screen.getByText('Record video'));
 fireEvent.click(screen.getByText('Confirm take'));
 await screen.findByText('Choose a task on the left to configure languages and output.');
 fireEvent.click(screen.getByRole('radio',{name:/Translate ASL/}));
 await waitFor(()=>expect(store.get(modalAtom)).toBe('setting'));
 expect(screen.getByRole('button',{name:/^Translate ASL ·/})).toBeTruthy();
 expect(screen.getByText('English')).toBeTruthy();
 expect(mocks.create).not.toHaveBeenCalled();
});

it('allows recording with audio for transcription while keeping its task configuration', () => {
 const store=setup('video_transcript'); fireEvent.click(screen.getByText('Record video'));
 expect(screen.getByText('Capture true 120')).toBeTruthy();
 expect(store.get(createJobContextAtom)?.job_type).toBe('video_transcript');
});

it('defaults to ASL without confirmation, rejects explicitly unknown signing, and submits target captions',async()=>{
 const store=setup();const cb=mocks.fileCallbacks;
 act(()=>cb.onPreviewReady('blob:asl',new File(['v'],'demo.mov',{type:'video/quicktime'})));
 act(()=>cb.onUploaded('asl-video','videos/999/asl-video/source.mov'));
 const video=document.querySelector('video')!;Object.defineProperty(video,'duration',{value:9});fireEvent.loadedMetadata(video);
 const submit=screen.getByRole('button',{name:/^Translate ASL ·/}).closest('button')!;
 expect((screen.getByLabelText('Input sign language') as HTMLSelectElement).value).toBe('ase');
 expect(submit.disabled).toBe(false);expect(screen.queryByText('Bilingual')).toBeNull();
 fireEvent.change(screen.getByLabelText('Input sign language'),{target:{value:'unknown'}});
 expect(screen.getByRole('alert').textContent).toContain('Only ASL');expect(submit.disabled).toBe(true);
 fireEvent.change(screen.getByLabelText('Input sign language'),{target:{value:'ase'}});
 mocks.estimate.mockResolvedValue(8);mocks.create.mockResolvedValue({project_id:'confirmed-asl'});
 fireEvent.click(submit);await waitFor(()=>expect(mocks.create).toHaveBeenCalledTimes(1));
 expect(mocks.create.mock.calls[0][0]).toMatchObject({video_id:'asl-video',job_settings:{job_type:'asl_translation',subtitles_enabled:'target',target_language:'en'}});
});

it('generic settings have no default task or quote; task switches preserve the video and default ASL',async()=>{
 const store=setup();act(()=>store.set(modalAtom,null));
 sessionStorage.setItem(MATERIAL_KEY,JSON.stringify({entry:'material',owner:999,videoId:'shared',url:'videos/999/shared/source.mp4',seconds:19,task:null,createdAt:Date.now()}));
 act(()=>window.dispatchEvent(new Event('curify-material-ready')));
 await screen.findByText('Choose a task on the left to configure languages and output.');expect(screen.getAllByRole('radio').every(i=>!(i as HTMLInputElement).checked)).toBe(true);expect(screen.queryByRole('button',{name:/credits/})).toBeNull();expect(screen.queryByText('No credits required')).toBeNull();expect(screen.getByRole('region',{name:'Task configuration'})).toBeTruthy();
 fireEvent.click(screen.getByRole('radio',{name:/Translate ASL/}));
 fireEvent.change(screen.getByLabelText('Input sign language'),{target:{value:'ase'}});
 fireEvent.click(screen.getByRole('radio',{name:/Add subtitles/}));
 expect(store.get(createJobContextAtom)?.job_type).toBe('subtitle_only');expect(screen.queryByLabelText('Input sign language')).toBeNull();
 fireEvent.click(screen.getByRole('radio',{name:/Translate ASL/}));
 expect((screen.getByLabelText('Input sign language') as HTMLSelectElement).value).toBe('ase');
 expect(screen.getByRole('button',{name:/^Translate ASL ·/}).closest('button')?.disabled).toBe(false);
 expect(screen.getByText('00:19')).toBeTruthy();expect(mocks.upload).not.toHaveBeenCalled();expect(mocks.create).not.toHaveBeenCalled();
});

it('blocks speech jobs for a recording captured without audio while allowing confirmed ASL',async()=>{
 const store=setup();act(()=>store.set(modalAtom,null));
 sessionStorage.setItem(MATERIAL_KEY,JSON.stringify({entry:'material',owner:999,videoId:'silent',url:'videos/999/silent/source.webm',seconds:9,task:'asl',hasAudio:false,createdAt:Date.now()}));
 act(()=>window.dispatchEvent(new Event('curify-material-ready')));await screen.findByLabelText('Input sign language');
 fireEvent.change(screen.getByLabelText('Input sign language'),{target:{value:'ase'}});
 expect(screen.getByRole('button',{name:/^Translate ASL ·/}).closest('button')?.disabled).toBe(false);
 fireEvent.click(screen.getByRole('radio',{name:/Add subtitles/}));
 expect(screen.getByRole('alert').textContent).toContain('no audio');
 expect(screen.getByRole('button',{name:/^Add subtitles ·/}).closest('button')?.disabled).toBe(true);expect(mocks.create).not.toHaveBeenCalled();
});

for(const variant of ['search','sidebar','hero'] as const) {
 it(`forces user 155 into new configuration from ${variant}, without creating a paid job`,async()=>{
  const store=createStore();store.set(userAtom,{user_id:155,non_expiring_credits:100} as any);
  mocks.upload.mockResolvedValue({video_id:'forced-video',blob_url:'videos/155/forced/source.webm'});
  render(<Provider store={store}><RoutedVideoMaterialEntry locale="en" variant={variant} onImage={()=>{}}/><RoutedCreateNewModal/></Provider>);
  fireEvent.click(screen.getByRole('button',{name:'Add video or image'}));
  fireEvent.click(screen.getByText('Record video'));fireEvent.click(screen.getByText('Confirm take'));
  await screen.findByRole('region',{name:'Task configuration'});
  expect(screen.queryByText('Continue to settings and quote')).toBeNull();
  expect(mocks.upload).toHaveBeenCalledTimes(1);expect(mocks.create).not.toHaveBeenCalled();
 });
}
it('keeps ordinary control accounts on task choice and legacy settings',async()=>{
 const id=Array.from({length:100},(_,i)=>i+1).find(i=>assignVideoTask(i).variant==='control')!;
 const store=createStore();store.set(userAtom,{user_id:id,non_expiring_credits:100} as any);
 mocks.upload.mockResolvedValue({video_id:'control-video',blob_url:`videos/${id}/control/source.webm`});
 render(<Provider store={store}><RoutedVideoMaterialEntry locale="en" variant="hero"/><RoutedCreateNewModal/></Provider>);
 fireEvent.click(screen.getByRole('button',{name:'Start video task'}));
 fireEvent.click(screen.getByText('Record video'));fireEvent.click(screen.getByText('Confirm take'));
 await screen.findByText('Continue to settings and quote');
 fireEvent.click(screen.getByRole('button',{name:'Translate ASL'}));fireEvent.click(screen.getByText('Continue to settings and quote'));
 await screen.findByText('Translate Signing');
 expect(screen.queryByRole('region',{name:'Task configuration'})).toBeNull();
 expect(screen.getByText('Bilingual')).toBeTruthy();expect(mocks.create).not.toHaveBeenCalled();
});
it('forces user 155 into the new SEO tool flow',async()=>{
 const store=createStore();store.set(userAtom,{user_id:155} as any);store.set(modalAtom,'setting');
 store.set(createJobContextAtom,{toolId:'asl-video-translator',slug:'asl-video-translator',job_type:'asl_translation'});
 render(<Provider store={store}><RoutedCreateNewModal/></Provider>);
 expect(await screen.findByRole('region',{name:'Task configuration'})).toBeTruthy();
 expect((screen.getByRole('radio',{name:/Translate ASL/}) as HTMLInputElement).checked).toBe(true);
 expect((screen.getByLabelText('Input sign language') as HTMLSelectElement).value).toBe('ase');
});

function genericHoverSettings(){
 const store=setup();act(()=>store.set(modalAtom,null));
 sessionStorage.setItem(MATERIAL_KEY,JSON.stringify({entry:'material',owner:999,videoId:'hover',url:'videos/999/hover/source.mp4',seconds:9,task:null,createdAt:Date.now()}));
 act(()=>window.dispatchEvent(new Event('curify-material-ready')));return store;
}
it('previews on hover without selecting, keeps preview across the column gap and resets on exit',()=>{
 const store=genericHoverSettings();vi.useFakeTimers();
 try{
  const card=screen.getByRole('radio',{name:/Translate ASL/}).closest('label')!;
  fireEvent.mouseEnter(card);act(()=>vi.advanceTimersByTime(100));
  expect(screen.getByRole('region',{name:'Translate ASL preview'})).toBeTruthy();
  expect(screen.getAllByRole('radio').every(i=>!(i as HTMLInputElement).checked)).toBe(true);
  expect(store.get(createJobContextAtom)?.job_type).toBe('subtitle_only');
  fireEvent.mouseLeave(card,{relatedTarget:screen.getByRole('region',{name:'Task configuration'})});
  expect(screen.getByRole('region',{name:'Translate ASL preview'})).toBeTruthy();
  expect(screen.queryByRole('button',{name:/^Translate ASL ·/})).toBeNull();expect(mocks.create).not.toHaveBeenCalled();
  fireEvent.mouseLeave(screen.getByTestId('video-task-layout'));
  expect(screen.queryByRole('region',{name:'Translate ASL preview'})).toBeNull();
  expect(screen.getByText('Choose a task on the left to configure languages and output.')).toBeTruthy();
 }finally{vi.useRealTimers();}
});
it('cancels stale hover timers on rapid switching, clicking and closing',()=>{
 const store=genericHoverSettings();vi.useFakeTimers();
 try{
  const asl=screen.getByRole('radio',{name:/Translate ASL/}),dub=screen.getByRole('radio',{name:/Translate & dub/});
  fireEvent.mouseEnter(asl.closest('label')!);act(()=>vi.advanceTimersByTime(50));
  fireEvent.mouseEnter(dub.closest('label')!);act(()=>vi.advanceTimersByTime(100));
  expect(screen.getByRole('region',{name:'Translate & dub preview'})).toBeTruthy();
  expect(screen.queryByRole('region',{name:'Translate ASL preview'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Select this task'}));
  expect((screen.getByRole('radio',{name:/Translate & dub/}) as HTMLInputElement).checked).toBe(true);
  expect(store.get(createJobContextAtom)?.job_type).toBe('full_translation');
  fireEvent.mouseEnter(screen.getByRole('radio',{name:/Translate ASL/}).closest('label')!);
  act(()=>store.set(modalAtom,null));act(()=>vi.advanceTimersByTime(500));
  expect(screen.queryByRole('region',{name:'Translate ASL preview'})).toBeNull();expect(store.get(modalAtom)).toBeNull();expect(mocks.create).not.toHaveBeenCalled();
 }finally{vi.useRealTimers();}
});
it('restores the selected task and its configuration after previewing another task',()=>{
 genericHoverSettings();fireEvent.click(screen.getByRole('radio',{name:/Translate ASL/}));
 fireEvent.click(screen.getByText('Female'));vi.useFakeTimers();
 try{
  fireEvent.mouseEnter(screen.getByRole('radio',{name:/Translate & dub/}).closest('label')!);act(()=>vi.advanceTimersByTime(100));
  expect(screen.getByRole('region',{name:'Translate & dub preview'})).toBeTruthy();
  fireEvent.mouseLeave(screen.getByTestId('video-task-layout'));
  expect((screen.getByRole('radio',{name:/Translate ASL/}) as HTMLInputElement).checked).toBe(true);
  expect(screen.getByRole('button',{name:'Translate ASL · 10 credits'})).toBeTruthy();expect(mocks.create).not.toHaveBeenCalled();
 }finally{vi.useRealTimers();}
});
it('cancels a pending hover when submission starts',()=>{
 genericHoverSettings();fireEvent.click(screen.getByRole('radio',{name:/Translate ASL/}));
 mocks.estimate.mockReturnValue(new Promise(()=>{}));vi.useFakeTimers();
 try{
  fireEvent.mouseEnter(screen.getByRole('radio',{name:/Translate & dub/}).closest('label')!);
  fireEvent.click(screen.getByRole('button',{name:'Translate ASL · 8 credits'}));act(()=>vi.advanceTimersByTime(500));
  expect(screen.queryByRole('region',{name:'Translate & dub preview'})).toBeNull();
  expect(screen.getByRole('button',{name:'Starting...'}).hasAttribute('disabled')).toBe(true);
  expect((screen.getByRole('radio',{name:/Translate ASL/}) as HTMLInputElement).checked).toBe(true);expect(mocks.create).not.toHaveBeenCalled();
 }finally{vi.useRealTimers();}
});

it('switches from the ASL hint to speech captions without another upload or a paid submission', async () => {
  mocks.upload.mockResolvedValue({ video_id: 'speech', blob_url: 'https://test.invalid/video.mp4' });
  const store = setup();
  fireEvent.click(screen.getByText('Record video'));
  fireEvent.click(screen.getByText('Confirm take'));
  await waitFor(() => expect(store.get(modalAtom)).toBe('setting'));
  fireEvent.click(screen.getByRole('button', {name:'Add subtitles'}));
  expect(store.get(createJobContextAtom)?.job_type).toBe('subtitle_only');
  expect(mocks.upload).toHaveBeenCalledTimes(1);
  expect(mocks.create).not.toHaveBeenCalled();
});
