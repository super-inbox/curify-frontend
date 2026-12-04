import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {Provider,createStore} from 'jotai';
import {userAtom} from '@/app/atoms/atoms';
import VideoMaterialEntry from '../VideoMaterialEntry';
import {MATERIAL_KEY} from '@/lib/material-video';
const m=vi.hoisted(()=>({upload:vi.fn(),push:vi.fn(),track:vi.fn()}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:m.push})}));
vi.mock('@/services/video',()=>({videoService:{uploadVideo:m.upload}}));
vi.mock('@/services/useTracking',()=>({useTracking:()=>({track:m.track})}));
beforeEach(()=>{vi.clearAllMocks();sessionStorage.clear();URL.createObjectURL=vi.fn(()=> 'blob:video');URL.revokeObjectURL=vi.fn();HTMLDialogElement.prototype.showModal=function(){this.open=true;};HTMLDialogElement.prototype.close=function(){this.open=false;};});
afterEach(cleanup);
function setup(){const store=createStore();store.set(userAtom,{user_id:7} as any);const r=render(<Provider store={store}><VideoMaterialEntry locale="en"/></Provider>);fireEvent.click(screen.getByLabelText('Add video material'));fireEvent.change(r.container.querySelector('input[type=file]')!,{target:{files:[new File(['v'],'video.mp4',{type:'video/mp4'})]}});const video=r.container.querySelector('video')!;Object.defineProperty(video,'duration',{value:9});fireEvent.loadedMetadata(video);return r;}
it('uploads once then explicitly hands off to settings with the same video',async()=>{
 m.upload.mockResolvedValue({video_id:'v',blob_url:'https://test.invalid/v'});setup();fireEvent.click(screen.getByText('Upload video'));await screen.findByText('Translate ASL signing');
 expect((screen.getByText('Continue to settings and quote') as HTMLButtonElement).disabled).toBe(true);
 fireEvent.change(screen.getByRole('textbox'),{target:{value:'ASL subtitles'}});expect(screen.getByText('Suggested')).toBeTruthy();fireEvent.click(screen.getByText('Translate ASL signing'));fireEvent.click(screen.getByText('Continue to settings and quote'));
 expect(m.upload).toHaveBeenCalledTimes(1);expect(m.push).toHaveBeenCalledWith('/tools/asl-video-translator?material=video');expect(JSON.parse(sessionStorage.getItem(MATERIAL_KEY)!)).toMatchObject({owner:7,videoId:'v',seconds:9,task:'asl'});
});
it('ignores upload completion after cancellation',async()=>{
 let resolve!: (v:any)=>void;m.upload.mockReturnValue(new Promise(r=>resolve=r));setup();fireEvent.click(screen.getByText('Upload video'));fireEvent.click(screen.getByLabelText('Close'));await act(async()=>resolve({video_id:'late',blob_url:'https://test.invalid/v'}));fireEvent.click(screen.getByLabelText('Add video material'));expect(screen.queryByText('Translate ASL signing')).toBeNull();expect(sessionStorage.getItem(MATERIAL_KEY)).toBeNull();
});
it('allows retry after upload failure',async()=>{
 m.upload.mockRejectedValueOnce(Error('fail')).mockResolvedValueOnce({video_id:'v',blob_url:'https://test.invalid/v'});setup();fireEvent.click(screen.getByText('Upload video'));await screen.findByRole('alert');fireEvent.click(screen.getByText('Upload video'));await waitFor(()=>expect(screen.getByText('Translate ASL signing')).toBeTruthy());expect(m.upload).toHaveBeenCalledTimes(2);
});
