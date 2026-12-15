import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {Provider,createStore} from 'jotai';
import {clientMountedAtom,userAtom} from '@/app/atoms/atoms';
import VideoMaterialEntry from '../VideoMaterialEntry';
import {MATERIAL_KEY} from '@/lib/material-video';
const m=vi.hoisted(()=>({upload:vi.fn(),metadata:vi.fn(),youtube:vi.fn(),push:vi.fn(),track:vi.fn()}));
const imageUpload=vi.hoisted(()=>vi.fn());
vi.mock('@/services/image',()=>({imageService:{uploadImage:imageUpload}}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:m.push})}));
vi.mock('@/services/video',()=>({videoService:{uploadVideo:m.upload,getYoutubeMetadata:m.metadata,uploadYoutubeVideo:m.youtube}}));
vi.mock('../CameraVideoInput',()=>({default:({onConfirm,audio,maxSeconds}:any)=><button type="button" onClick={()=>onConfirm({file:new File(['v'],'record.webm',{type:'video/webm'}),durationSeconds:119})}>Confirm camera {String(audio)} {maxSeconds}</button>}));
vi.mock('@/services/useTracking',()=>({useTracking:()=>({track:m.track})}));
beforeEach(()=>{vi.clearAllMocks();sessionStorage.clear();localStorage.clear();URL.createObjectURL=vi.fn(()=> 'blob:video');URL.revokeObjectURL=vi.fn();HTMLDialogElement.prototype.showModal=function(){this.open=true;};HTMLDialogElement.prototype.close=function(){this.open=false;};});
afterEach(cleanup);
function setup(select=true){const store=createStore();store.set(userAtom,{user_id:7} as any);const r=render(<Provider store={store}><VideoMaterialEntry locale="en"/></Provider>);fireEvent.click(screen.getByLabelText('Add video material'));if(!select)return r;fireEvent.change(document.querySelector('input[type=file]')!,{target:{files:[new File(['v'],'video.mp4',{type:'video/mp4'})]}});const video=document.querySelector('video')!;Object.defineProperty(video,'duration',{value:9});fireEvent.loadedMetadata(video);return r;}
it('uploads once then explicitly hands off to settings with the same video',async()=>{
 m.upload.mockResolvedValue({video_id:'v',blob_url:'https://test.invalid/v'});setup();await screen.findByText('Video ready. Choose your task, languages and credits next.');
 expect((screen.getByText('Continue to settings and quote').closest('button') as HTMLButtonElement).disabled).toBe(false);
 expect(screen.queryByRole('textbox')).toBeNull();expect(screen.queryByText('Suggested')).toBeNull();expect(screen.queryByText(/worksheet/i)).toBeNull();expect(screen.queryByText('Translate ASL signing')).toBeNull();fireEvent.click(screen.getByText('Continue to settings and quote'));
 expect(document.querySelector('input[type=file]')).toBeNull();expect(screen.queryByText('Upload video')).toBeNull();expect(m.upload).toHaveBeenCalledTimes(1);expect(m.push).not.toHaveBeenCalled();expect(JSON.parse(sessionStorage.getItem(MATERIAL_KEY)!)).toMatchObject({owner:7,videoId:'v',seconds:9,task:null});
});
it('ignores upload completion after cancellation',async()=>{
 let resolve!: (v:any)=>void;m.upload.mockReturnValue(new Promise(r=>resolve=r));setup();fireEvent.click(screen.getByLabelText('Close'));await act(async()=>resolve({video_id:'late',blob_url:'https://test.invalid/v'}));fireEvent.click(screen.getByLabelText('Add video material'));expect(screen.queryByText('Translate ASL signing')).toBeNull();expect(sessionStorage.getItem(MATERIAL_KEY)).toBeNull();
});
it('allows retry after upload failure',async()=>{
 m.upload.mockRejectedValueOnce(Error('fail')).mockResolvedValueOnce({video_id:'v',blob_url:'https://test.invalid/v'});setup();await screen.findByRole('alert');fireEvent.click(screen.getByText('Retry upload'));await waitFor(()=>expect(screen.getByText('Video ready. Choose your task, languages and credits next.')).toBeTruthy());expect(m.upload).toHaveBeenCalledTimes(2);
});

it('imports YouTube once, keeps duration and passes the same video to task settings',async()=>{
 m.metadata.mockResolvedValue({duration_seconds:75,title:'A lesson'});m.youtube.mockResolvedValue({video_id:'yt',blob_url:'https://test.invalid/yt'});
 setup(false);fireEvent.click(screen.getByText('YouTube'));fireEvent.change(screen.getByPlaceholderText('https://www.youtube.com/watch?v=…'),{target:{value:'https://www.youtube.com/watch?v=abcdefghijk'}});
 fireEvent.click(screen.getByText('Check video'));await screen.findByText('A lesson');fireEvent.click(screen.getByText('Import video'));await screen.findByText('Video ready. Choose your task, languages and credits next.');
fireEvent.click(screen.getByText('Continue to settings and quote'));
 expect(m.youtube).toHaveBeenCalledTimes(1);expect(m.upload).not.toHaveBeenCalled();expect(JSON.parse(sessionStorage.getItem(MATERIAL_KEY)!)).toMatchObject({videoId:'yt',seconds:75,task:null});
});
it('discards stale YouTube responses after closing',async()=>{
 let resolve!:(v:any)=>void;m.metadata.mockReturnValue(new Promise(r=>resolve=r));setup(false);fireEvent.click(screen.getByText('YouTube'));fireEvent.change(screen.getByPlaceholderText('https://www.youtube.com/watch?v=…'),{target:{value:'https://youtu.be/abcdefghijk'}});fireEvent.click(screen.getByText('Check video'));fireEvent.click(screen.getByLabelText('Close'));
 await act(async()=>resolve({duration_seconds:75,title:'Late'}));fireEvent.click(screen.getByLabelText('Add video material'));expect(screen.queryByText('Late')).toBeNull();expect(m.youtube).not.toHaveBeenCalled();
});
it('records with optional audio, a two-minute cap, and uploads only on confirmation',async()=>{
 m.upload.mockResolvedValue({video_id:'camera',blob_url:'https://test.invalid/camera'});setup(false);fireEvent.click(screen.getByText('Record video'));
 expect(screen.getByText('Confirm camera true 120')).toBeTruthy();expect(m.upload).not.toHaveBeenCalled();
 fireEvent.click(screen.getByLabelText('Record microphone audio (for speech subtitles / dubbing)'));fireEvent.click(screen.getByText('Confirm camera false 120'));await screen.findByText('Video ready. Choose your task, languages and credits next.');
 expect(m.upload.mock.calls[0][0].type).toBe('video/webm');fireEvent.click(screen.getByText('Continue to settings and quote'));expect(JSON.parse(sessionStorage.getItem(MATERIAL_KEY)!)).toMatchObject({videoId:'camera',seconds:119});
});

it('opens the same video source flow from the sidebar without navigating',()=>{
 render(<Provider><VideoMaterialEntry locale="en" variant="sidebar"/></Provider>);
 fireEvent.click(screen.getByRole('button',{name:'Start video project'}));
 const dialog=screen.getByRole('dialog',{name:'Add media'});
 expect(dialog.parentElement).toBe(document.body);
 expect(dialog.className).toContain('z-[100]');
 expect(dialog.firstElementChild?.className).toContain('w-[30rem]');
 expect(dialog.firstElementChild?.className).toContain('max-w-[calc(100vw-2rem)]');
 expect(screen.getByText('Upload file')).toBeTruthy();
 expect(screen.getByText('Record video')).toBeTruthy();
 expect(screen.getByText('YouTube')).toBeTruthy();
 expect(m.track).toHaveBeenCalledWith(expect.objectContaining({contentId:'material-video:open:sidebar'}));
 expect(m.push).not.toHaveBeenCalled();
});

it('resumes a selected file after sign-in without selecting it again or creating a paid task',async()=>{
 const store=createStore();m.upload.mockResolvedValue({video_id:'resumed',blob_url:'https://test.invalid/resumed'});
 render(<Provider store={store}><VideoMaterialEntry locale="en"/></Provider>);
 fireEvent.click(screen.getByLabelText('Add video material'));
 const file=new File(['v'],'before-login.mp4',{type:'video/mp4'});
 fireEvent.change(document.querySelector('input[type=file]')!,{target:{files:[file]}});
 expect(m.upload).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Sign in to continue'));
 expect(screen.queryByRole('dialog')).toBeNull();
 await act(async()=>store.set(userAtom,{user_id:7} as any));
 await screen.findByText('Video ready. Choose your task, languages and credits next.');
 expect(m.upload).toHaveBeenCalledTimes(1);expect(m.upload).toHaveBeenCalledWith(file);
 expect(m.push).not.toHaveBeenCalled();expect(sessionStorage.getItem(MATERIAL_KEY)).toBeNull();
});
it('resumes the checked YouTube URL after sign-in without importing until confirmation',async()=>{
 const store=createStore();m.metadata.mockResolvedValue({duration_seconds:75,title:'Retained lesson'});
 render(<Provider store={store}><VideoMaterialEntry locale="en"/></Provider>);
 fireEvent.click(screen.getByLabelText('Add video material'));fireEvent.click(screen.getByText('YouTube'));
 fireEvent.change(screen.getByPlaceholderText('https://www.youtube.com/watch?v=…'),{target:{value:'https://youtu.be/abcdefghijk'}});
 fireEvent.click(screen.getByText('Check video'));await screen.findByText('Retained lesson');
 fireEvent.click(screen.getByText('Sign in to continue'));await act(async()=>store.set(userAtom,{user_id:7} as any));
 expect(await screen.findByText('Retained lesson')).toBeTruthy();expect(screen.getByText('Import video')).toBeTruthy();expect(m.youtube).not.toHaveBeenCalled();
});

it('opens video by default and returns the uploaded image to search without creating a video',async()=>{
 const store=createStore();
 store.set(userAtom,{user_id:7} as any);
 store.set(clientMountedAtom,true);
 const attach=vi.fn();
 imageUpload.mockResolvedValue({image_id:'a',blob_url:'images/uploads/7/a.jpg'});
 render(<Provider store={store}><VideoMaterialEntry locale="en" onImage={attach}/></Provider>);
 fireEvent.click(screen.getByLabelText('Add video or image'));
 expect(screen.getByText('Add media')).toBeTruthy();
 fireEvent.click(screen.getByText('Image material'));
 fireEvent.change(document.querySelector('input[accept*="jpg"]')!,{target:{files:[new File(['img'],'robot.jpg',{type:'image/jpeg'})]}});
 await screen.findByText('Add to search bar →');
 expect(attach).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Add to search bar →'));
 await waitFor(()=>expect(attach).toHaveBeenCalledWith('images/uploads/7/a.jpg','blob:video'));
 expect(m.upload).not.toHaveBeenCalled();
 expect(screen.queryByRole('dialog')).toBeNull();
 fireEvent.click(screen.getByLabelText('Add video or image'));
 expect(screen.getByText('Add media')).toBeTruthy();
});

it('keeps both uploaded drafts when switching material types and only hands off on confirmation',async()=>{
 const store=createStore();store.set(userAtom,{user_id:7} as any);store.set(clientMountedAtom,true);
 const attach=vi.fn();m.upload.mockResolvedValue({video_id:'kept',blob_url:'videos/7/kept/source.mp4'});
 imageUpload.mockResolvedValue({image_id:'a',blob_url:'images/uploads/7/a.jpg'});
 render(<Provider store={store}><VideoMaterialEntry locale="en" onImage={attach}/></Provider>);
 fireEvent.click(screen.getByLabelText('Add video or image'));
 fireEvent.change(document.querySelector('input[accept*="mp4"]')!,{target:{files:[new File(['v'],'demo.mov',{type:'video/quicktime'})]}});
 const video=document.querySelector('video')!;Object.defineProperty(video,'duration',{value:9});fireEvent.loadedMetadata(video);
 await screen.findByText('Continue to settings and quote');
 fireEvent.click(screen.getByText('Image material'));
 expect(screen.queryByRole('button',{name:'YouTube'})).toBeNull();
 fireEvent.change(document.querySelector('input[accept*="jpg"]')!,{target:{files:[new File(['i'],'reference.png',{type:'image/png'})]}});
 await screen.findByText('Add to search bar →');
 fireEvent.click(screen.getByText('Video material'));
 expect(screen.getByRole('button',{name:'Continue to settings and quote'})).toBeTruthy();
 fireEvent.click(screen.getByText('Image material'));
 expect(screen.getByRole('img',{name:'Reference'})).toBeTruthy();
 expect(m.upload).toHaveBeenCalledTimes(1);expect(imageUpload).toHaveBeenCalledTimes(1);expect(attach).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Add to search bar →'));expect(attach).toHaveBeenCalledTimes(1);
});

it('discards both drafts and ignores an image response when the account changes',async()=>{
 const store=createStore();store.set(userAtom,{user_id:7} as any);store.set(clientMountedAtom,true);
 let resolve!:(v:any)=>void;imageUpload.mockReturnValue(new Promise(r=>resolve=r));const attach=vi.fn();
 render(<Provider store={store}><VideoMaterialEntry locale="en" onImage={attach}/></Provider>);
 fireEvent.click(screen.getByLabelText('Add video or image'));fireEvent.click(screen.getByText('Image material'));
 fireEvent.change(document.querySelector('input[accept*="jpg"]')!,{target:{files:[new File(['i'],'reference.png',{type:'image/png'})]}});
 act(()=>store.set(userAtom,{user_id:8} as any));
 await act(async()=>resolve({image_id:'late',blob_url:'images/uploads/7/late.jpg'}));
 expect(screen.queryByRole('dialog')).toBeNull();expect(attach).not.toHaveBeenCalled();
 fireEvent.click(screen.getByLabelText('Add video or image'));fireEvent.click(screen.getByText('Image material'));
 expect(screen.queryByText('Add to search bar →')).toBeNull();
});
