'use client';
import {useEffect,useRef,useState} from 'react';
import {useAtomValue,useSetAtom} from 'jotai';
import {userAtom,drawerAtom} from '@/app/atoms/atoms';
import {useRouter} from 'next/navigation';
import {videoService} from '@/services/video';
import Upload from './Upload';
import CameraVideoInput from './CameraVideoInput';
import type {CameraTake} from '@/lib/media/use-camera-recording';
import {youtubeSource} from '@/lib/searchQuality';
import {VIDEO_TASKS,MATERIAL_KEY,type VideoTask} from '@/lib/material-video';
import {MODAL_PANEL_CLASSES,ModalHeader} from './Modal';
import ButtonNormal from './button/ButtonNormal';
import { Upload as UploadIcon, Video, Youtube, ArrowRight, CheckCircle2 } from 'lucide-react';
import {useTracking} from '@/services/useTracking';

export default function VideoMaterialEntry({locale}:{locale:string}) {
  const zh=locale==='zh'; const user=useAtomValue(userAtom);const drawer=useSetAtom(drawerAtom);const router=useRouter();
  const {track}=useTracking();const dialog=useRef<HTMLDialogElement>(null);const epoch=useRef(0);
  const [open,setOpen]=useState(false),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(''),[seconds,setSeconds]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(''),[selected,setSelected]=useState<VideoTask['id']|null>(null);
  const [inputMode,setInputMode]=useState<'file'|'camera'|'youtube'>('file');
  const [recordAudio,setRecordAudio]=useState(true);
  const [youtubeUrl,setYoutubeUrl]=useState('');
  const [youtubeMeta,setYoutubeMeta]=useState<{duration_seconds:number;title?:string}|null>(null);
  const [uploaded,setUploaded]=useState<{video_id:string;blob_url:string}|null>(null);
  const event=(stage:string)=>track({contentId:`material-video:${stage}`,contentType:'menu_link',actionType:'click'});
  const close=()=>{epoch.current++;setOpen(false);setBusy(false);setFile(null);setPreview('');setUploaded(null);setSeconds(0);setError('');setSelected(null);setInputMode('file');setYoutubeUrl('');setYoutubeMeta(null);};
  useEffect(()=>{if(open)dialog.current?.showModal();else dialog.current?.close();},[open]);
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview);},[preview]);
  useEffect(()=>{epoch.current++;setUploaded(null);setBusy(false);},[user?.user_id]);
  useEffect(()=>()=>{epoch.current++;},[]);
  const upload=async()=>{
    if(!file||!user?.user_id||busy||seconds<=0)return;
    const version=++epoch.current;setBusy(true);setError('');event('upload-start');
    try{const result=await videoService.uploadVideo(file);if(version!==epoch.current)return;
      if(!result?.video_id||!result.blob_url)throw Error('upload');setUploaded(result);event('upload-success');
    }catch{if(version===epoch.current){setError(zh?'上传失败，请重试。':'Upload failed. Please retry.');event('upload-error');}}
    finally{if(version===epoch.current)setBusy(false);}
  };
  const changeMode=(mode:'file'|'camera'|'youtube')=>{
    epoch.current++;setBusy(false);setError('');setInputMode(mode);setUploaded(null);setFile(null);setPreview('');setSeconds(0);setYoutubeMeta(null);
    event(`source:${mode}`);
  };
  const selectFile=(next:File)=>{epoch.current++;setSeconds(0);setUploaded(null);setError('');setFile(next);setPreview(URL.createObjectURL(next));event('file-selected');};
  const useRecording=async(take:CameraTake)=>{
    if(!user?.user_id)return;
    const version=++epoch.current;setBusy(true);setError('');event('upload-start');
    try {
      const result=await videoService.uploadVideo(take.file);
      if(version!==epoch.current)return;
      if(!result?.video_id||!result.blob_url)throw Error('upload');
      setUploaded(result);setSeconds(take.durationSeconds);setPreview(URL.createObjectURL(take.file));event('upload-success');
    } catch(error) {if(version===epoch.current){event('upload-error');throw error;}}
    finally {if(version===epoch.current)setBusy(false);}
  };
  const readYoutube=async()=>{
    const url=youtubeSource(youtubeUrl.trim());
    if(!url){setError(zh?'请输入有效的 YouTube 视频链接。':'Enter a valid YouTube video URL.');return;}
    const version=++epoch.current;setBusy(true);setError('');setYoutubeMeta(null);
    try {const meta=await videoService.getYoutubeMetadata(url);if(version!==epoch.current)return;
      if(!Number.isFinite(meta.duration_seconds)||meta.duration_seconds<=0)throw Error('duration');
      setYoutubeMeta(meta);event('youtube-checked');
    }catch{if(version===epoch.current)setError(zh?'无法读取视频，请检查链接或上传本地文件。':'Cannot read this video. Check the URL or upload a file.');}
    finally{if(version===epoch.current)setBusy(false);}
  };
  const importYoutube=async()=>{
    const url=youtubeSource(youtubeUrl.trim());if(!url||!youtubeMeta||!user?.user_id||busy)return;
    const version=++epoch.current;setBusy(true);setError('');event('upload-start');
    try {const result=await videoService.uploadYoutubeVideo(url);if(version!==epoch.current)return;
      if(!result?.video_id||!result.blob_url)throw Error('upload');
      setUploaded(result);setPreview(result.blob_url);setSeconds(youtubeMeta.duration_seconds);event('upload-success');
    }catch{if(version===epoch.current){setError(zh?'导入失败，请重试或上传本地文件。':'Import failed. Retry or upload a file.');event('upload-error');}}
    finally{if(version===epoch.current)setBusy(false);}
  };
  const choose=(id:VideoTask['id'])=>{setSelected(id);event(`select:${id}`);};
  const proceed=()=>{
    const task=VIDEO_TASKS.find(t=>t.id===selected);if(!task||!uploaded||!user?.user_id)return;
    try{sessionStorage.setItem(MATERIAL_KEY,JSON.stringify({owner:user.user_id,videoId:uploaded.video_id,url:uploaded.blob_url,seconds,task:task.id,createdAt:Date.now()}));}
    catch{setError(zh?'浏览器无法保留素材，请允许站点存储后重试。':'Browser storage is unavailable. Enable site storage and retry.');return;}
    event(`handoff:${task.id}`);window.dispatchEvent(new Event("curify-material-ready"));router.push(`${locale==='en'?'':`/${locale}`}/tools/${task.slug}?material=video`);close();
  };
  return <>
    <button type="button" aria-label={zh?'添加视频素材':'Add video material'} title={zh?'用你的视频开始制作':'Start with your video'} onClick={()=>{setOpen(true);event('open');}} className="absolute right-11 cursor-pointer rounded-full p-2 text-blue-600 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500"><span aria-hidden className="text-xl leading-none">＋</span></button>
    <dialog ref={dialog} onCancel={close} className={`m-auto w-[min(94vw,38rem)] border-0 text-[var(--c1)] overflow-y-auto shadow-[0_0_1.25rem_rgba(var(--p-purple-rgb),0.3)] backdrop:bg-[rgba(var(--c1-rgb),0.2)] ${MODAL_PANEL_CLASSES.replace('flex flex-col', 'open:flex flex-col')}`} aria-label={zh?'用你的视频开始制作':'Start with your video'}>
      <ModalHeader title={zh?'用你的视频开始制作':'Start with your video'} onClose={close} closeLabel={zh?'关闭':'Close'} />
      <p className="mb-5 text-sm leading-relaxed text-[var(--c2)]">{zh?'上传一次，再选择任务。确认设置和积分后才开始生成。':'Upload once, then choose a task. Generation starts only after you review settings and credits.'}</p>
      {!uploaded&&<>
        <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-[rgba(var(--c1-rgb),0.04)] p-1" role="group" aria-label={zh?'视频来源':'Video source'}>
          {(['file','camera','youtube'] as const).map(mode=>{
            const SourceIcon=mode==='file'?UploadIcon:mode==='camera'?Video:Youtube;
            return <button key={mode} type="button" disabled={busy} aria-pressed={inputMode===mode} onClick={()=>changeMode(mode)} className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg px-2 py-3 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--p-blue)] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-row ${inputMode===mode?'bg-white text-[var(--p-blue)] shadow-sm':'text-[var(--c2)] hover:bg-white/60'}`}>
              <SourceIcon size={17} aria-hidden="true" />
              {mode==='file'?(zh?'上传视频':'Upload file'):mode==='camera'?(zh?'录制视频':'Record video'):'YouTube'}
            </button>;
          })}
        </div>
        {inputMode==='file'&&!busy&&<Upload compact acceptedKinds="video" onUploaded={()=>{}} onFileSelected={selectFile} onUploadError={message=>setError(message)} />}
        {inputMode==='camera'&&open&&user?.user_id&&<>
          <label className="flex items-center gap-2 mb-3 text-sm"><input type="checkbox" checked={recordAudio} disabled={busy} onChange={e=>setRecordAudio(e.target.checked)}/>{zh?'录制麦克风声音（语音字幕／配音需要）':'Record microphone audio (for speech subtitles / dubbing)'}</label>
          <CameraVideoInput key={String(recordAudio)} zh={zh} audio={recordAudio} maxSeconds={120} onConfirm={useRecording} onCancel={()=>changeMode('file')} onEvent={stage=>event(`camera:${stage}`)} />
        </>}
        {inputMode==='youtube'&&<div className="space-y-3">
          <label className="block text-sm">YouTube URL<input type="url" onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(!busy)void readYoutube();}}} value={youtubeUrl} disabled={busy} onChange={e=>{epoch.current++;setYoutubeUrl(e.target.value);setYoutubeMeta(null);setError('');}} placeholder="https://www.youtube.com/watch?v=…" className="mt-2 w-full rounded-[0.675rem] border-0 bg-white px-4 py-3 text-sm text-[var(--c2)] outline-none shadow-[inset_0_0_0_1px_var(--c4)] transition-shadow placeholder:text-[var(--c4)] hover:shadow-[inset_0_0_0_1px_var(--p-blue-hover)] focus:shadow-[inset_0_0_0_1px_var(--p-blue)]" /></label>
          <ButtonNormal disabled={busy||!youtubeUrl.trim()} onClick={readYoutube} whiteConfig={["no-highlight"]}>{busy?(zh?'处理中…':'Working…'):(zh?'检查视频':'Check video')}</ButtonNormal>
          {youtubeMeta&&<div className="rounded-xl bg-[rgba(var(--p-blue-rgb),0.04)] p-4 text-sm leading-relaxed"><p>{youtubeMeta.title}</p><p>{Math.ceil(youtubeMeta.duration_seconds)} {zh?'秒':'seconds'}</p><p>{zh?'导入后选择任务，再确认配置和积分。':'Choose a task after importing, then review settings and credits.'}</p>
            {user?.user_id&&<ButtonNormal disabled={busy} onClick={importYoutube} className="mt-3">{zh?'导入视频':'Import video'}</ButtonNormal>}
          </div>}
        </div>}
      </>}
      {preview&&<video className="w-full max-h-40 rounded-lg bg-black" src={preview} controls preload="metadata" onLoadedMetadata={e=>{const n=e.currentTarget.duration;if(Number.isFinite(n)&&n>0)setSeconds(n);}} onError={()=>setError(zh?'无法预览或读取时长，请尝试 MP4 视频。':'Cannot read this video. Try an MP4 file.')} />}
      {!uploaded&&<div className="mt-5 border-t border-[rgba(var(--c1-rgb),0.08)] pt-5">{!user?.user_id?<ButtonNormal onClick={()=>{dialog.current?.close();setOpen(false);drawer('signin');}} className="w-full">{zh?'登录后上传（保留已选视频）':'Sign in to upload (keep selected video)'}</ButtonNormal>:inputMode==='file'?<ButtonNormal disabled={!file||seconds<=0||busy} onClick={upload} className="w-full">{busy?(zh?'正在上传…':'Uploading…'):(zh?'上传视频':'Upload video')}</ButtonNormal>:null}</div>}
      {uploaded&&<>
        <p className="mt-4 mb-2 text-sm text-[var(--c2)]">{zh?'选择任务':'Choose a task'}</p>
        <div className="grid gap-2">{VIDEO_TASKS.map(t=><button type="button" key={t.id} aria-pressed={selected===t.id} onClick={()=>choose(t.id)} className={`flex cursor-pointer items-center justify-between gap-3 text-left rounded-xl border p-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--p-blue)] ${selected===t.id?'border-[var(--p-blue)] bg-[rgba(var(--p-blue-rgb),0.04)] text-[var(--p-blue)]':'border-[var(--c5)] hover:border-[var(--p-purple)]'}`}>{zh?t.zh:t.en}{selected===t.id&&<CheckCircle2 size={18} aria-hidden="true" />}</button>)}</div>
        <ButtonNormal disabled={!selected||seconds<=0} onClick={proceed} className="mt-5 flex w-full items-center justify-center gap-2">{zh?'继续设置与报价':'Continue to settings and quote'}<ArrowRight size={16} aria-hidden="true" /></ButtonNormal>
      </>}
      {error&&<p role="alert" className="mt-3 text-red-600">{error}</p>}
    </dialog>
  </>;
}
