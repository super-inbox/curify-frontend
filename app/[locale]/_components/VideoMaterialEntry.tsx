'use client';
import {useEffect,useRef,useState} from 'react';
import {useAtomValue,useSetAtom} from 'jotai';
import {userAtom,drawerAtom} from '@/app/atoms/atoms';
import {videoService} from '@/services/video';
import ReferenceImageUpload from './ReferenceImageUpload';
import Upload from './Upload';
import VideoSourceTabs from './VideoSourceTabs';
import CameraVideoInput from './CameraVideoInput';
import type {CameraTake} from '@/lib/media/use-camera-recording';
import {youtubeSource} from '@/lib/searchQuality';
import {MATERIAL_KEY,videoPlaybackUrl,VIDEO_TASKS,type VideoTask} from '@/lib/material-video';
import Modal from './Modal';
import ButtonNormal from './button/ButtonNormal';
import { Video, Plus, ArrowRight, } from 'lucide-react';
import {useTracking} from '@/services/useTracking';

import {trackVideoTaskEvent, useVideoTaskExperiment} from '@/lib/use-video-task-experiment';

export function VideoMaterialEntryV2({locale,variant='search',onImage,onOpen,onStage,onAuthResumed,autoSettings=true}:{locale:string;onImage?:(url:string,preview:string)=>void;onOpen?:()=>void;onStage?:(stage:string,source:string)=>void;onAuthResumed?:()=>void;autoSettings?:boolean;variant?:'search'|'sidebar'|'hero'}) {
  const zh=locale==='zh'; const user=useAtomValue(userAtom);const drawer=useSetAtom(drawerAtom);
  const {track}=useTracking();const epoch=useRef(0);const resumeAfterLogin=useRef(false);
  const [open,setOpen]=useState(false),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(''),[seconds,setSeconds]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [selected,setSelected]=useState<VideoTask['id']|null>(null);
  const [imageMode,setImageMode]=useState(false);
  const [imageBusy,setImageBusy]=useState(false);
  const [imageUrl,setImageUrl]=useState<string|null>(null);
  const uploadedOwner=useRef<string|number|undefined>(undefined);
  const imagePreview=useRef("");
  const videoPreview=useRef<HTMLVideoElement>(null);
  useEffect(()=>{if(imageMode)videoPreview.current?.pause();},[imageMode]);
  const imageEpoch=useRef(0);
  const imageVersion=imageEpoch.current;
  function discardImage(){
    imageEpoch.current++;
    if(imagePreview.current) URL.revokeObjectURL(imagePreview.current);
    imagePreview.current="";
    setImageBusy(false);setImageUrl(null);
  }
  const [inputMode,setInputMode]=useState<'file'|'camera'|'youtube'>('file');
  const [recordAudio,setRecordAudio]=useState(true);
  const [youtubeUrl,setYoutubeUrl]=useState('');
  const [youtubeMeta,setYoutubeMeta]=useState<{duration_seconds:number;title?:string}|null>(null);
  const [uploaded,setUploaded]=useState<{video_id:string;blob_url:string}|null>(null);
  const event = (stage: string, source = inputMode) => {
    track({ contentId: `material-video:${stage}`, contentType: 'menu_link', actionType: 'click' });
    onStage?.(stage, source);
  };
  const requestSignIn = (kind: 'image' | 'video') => {
    event(`auth-required:${kind}`);
    resumeAfterLogin.current = true;
    setOpen(false);
    drawer('signin');
  };
  const close=()=>{setSelected(null);setImageMode(false);discardImage();resumeAfterLogin.current=false;epoch.current++;setOpen(false);setBusy(false);setFile(null);setPreview('');setUploaded(null);setSeconds(0);setError('');setInputMode('file');setYoutubeUrl('');setYoutubeMeta(null);};
  useEffect(()=>{if(!open)return;const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')close();};document.addEventListener('keydown',escape);return()=>document.removeEventListener('keydown',escape);},[open]);
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview);},[preview]);
  useEffect(()=>{epoch.current++;discardImage();uploadedOwner.current=undefined;setUploaded(null);setBusy(false);if(!resumeAfterLogin.current){setFile(null);setPreview('');setSeconds(0);setInputMode('file');setYoutubeUrl('');setYoutubeMeta(null);setError('');setImageMode(false);setOpen(false);}if(user?.user_id&&resumeAfterLogin.current){resumeAfterLogin.current=false;setOpen(true);onAuthResumed?.();event("auth-resumed");}},[user?.user_id]);
  useEffect(()=>()=>{epoch.current++;imageEpoch.current++;if(imagePreview.current)URL.revokeObjectURL(imagePreview.current);},[]);
  const upload=async(candidate:File|null=file)=>{
    if(!candidate||!user?.user_id||busy)return;
    const version=++epoch.current;setBusy(true);setError('');event('upload-start');
    try{const result=await videoService.uploadVideo(candidate);if(version!==epoch.current)return;
      if(!result?.video_id||!result.blob_url)throw Error('upload');uploadedOwner.current=user.user_id;setUploaded(result);event('upload-success');
    }catch{if(version===epoch.current){setError(zh?'上传失败，请重试。':'Upload failed. Please retry.');event('upload-error');}}
    finally{if(version===epoch.current)setBusy(false);}
  };
  useEffect(()=>{if(open&&file&&user?.user_id&&!uploaded&&!busy&&!error)void upload(file);},[open,user?.user_id]);
  const changeMode=(mode:'file'|'camera'|'youtube')=>{
    epoch.current++;setBusy(false);setError('');setInputMode(mode);setUploaded(null);setFile(null);setPreview('');setSeconds(0);setYoutubeMeta(null);
    event(`source:${mode}`, mode);
  };
  const selectFile=(next:File)=>{epoch.current++;setSeconds(0);setUploaded(null);setError('');setFile(next);setPreview(URL.createObjectURL(next));event('file-selected');if(user?.user_id)void upload(next);};
  const useRecording=async(take:CameraTake)=>{
    if(!user?.user_id)return;
    const version=++epoch.current;setBusy(true);setError('');event('upload-start');
    try {
      const result=await videoService.uploadVideo(take.file);
      if(version!==epoch.current)return;
      if(!result?.video_id||!result.blob_url)throw Error('upload');
      uploadedOwner.current=user.user_id;setUploaded(result);setFile(take.file);setSeconds(take.durationSeconds);setPreview(URL.createObjectURL(take.file));event('upload-success');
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
      uploadedOwner.current=user.user_id;setUploaded(result);setPreview(videoPlaybackUrl(result.blob_url)||'');setSeconds(youtubeMeta.duration_seconds);event('upload-success');
    }catch{if(version===epoch.current){setError(zh?'导入失败，请重试或上传本地文件。':'Import failed. Retry or upload a file.');event('upload-error');}}
    finally{if(version===epoch.current)setBusy(false);}
  };
  const proceed=()=>{
    if((!autoSettings&&!selected)||!uploaded||!user?.user_id||uploadedOwner.current!==user.user_id||!Number.isFinite(seconds)||seconds<=0)return;
    try{sessionStorage.setItem(MATERIAL_KEY,JSON.stringify({entry:'material',owner:user.user_id,videoId:uploaded.video_id,url:uploaded.blob_url,seconds,task:autoSettings?null:selected,hasAudio:inputMode==='camera'?recordAudio:undefined,createdAt:Date.now()}));}
    catch{setError(zh?'浏览器无法保留素材，请允许站点存储后重试。':'Browser storage is unavailable. Enable site storage and retry.');return;}
    event('handoff:settings');window.dispatchEvent(new CustomEvent("curify-material-ready",{detail:{file}}));close();
  };
  useEffect(()=>{
    if(autoSettings&&open&&!imageMode&&uploaded&&seconds>0)proceed();
  },[autoSettings,open,imageMode,uploaded,seconds,user?.user_id]);
  return <>
    <button type="button" aria-label={onImage?(zh?'添加视频或图片':'Add video or image'):variant==='hero'?(zh?'开始视频任务':'Start video task'):variant==='sidebar'?(zh?'开始视频项目':'Start video project'):(zh?'添加视频素材':'Add video material')} title={onImage?(zh?'添加视频或图片':'Add video or image'):(zh?'开始视频项目':'Start video project')} onClick={()=>{onOpen?.();setOpen(true);event(variant==='sidebar'?'open:sidebar':variant==='hero'?'open:hero':'open');}} className={variant==='hero'?"inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-purple-700":variant==='sidebar'?"group relative flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-blue-600 transition-colors hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500":"absolute right-11 cursor-pointer rounded-full p-2 text-blue-600 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500"}>
      {variant==='hero'?<><Video size={18} aria-hidden="true"/>{zh?'开始视频任务':'Start video task'}</>:variant==='sidebar'?<span className="relative" aria-hidden="true"><Video size={28}/><Plus size={12} strokeWidth={3} className="absolute left-[4px] top-[8px]"/></span>:<span aria-hidden className="text-xl leading-none">＋</span>}
      {variant==='sidebar'&&<span className="pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-2 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{zh?'开始视频项目':'Start video project'}</span>}
    </button>
    {open&&<Modal title={zh?'添加素材':'Add media'} open={open} onClose={()=>close()}>
      {onImage && <div className="mb-4 flex gap-1 rounded-xl bg-neutral-100 p-1">
        {[false,true].map(isImage=><button key={String(isImage)} type="button" disabled={busy||imageBusy}
          aria-pressed={imageMode===isImage}
          className="flex-1 cursor-pointer rounded-lg py-2 text-sm font-semibold text-neutral-600 aria-pressed:bg-white aria-pressed:text-blue-600 aria-pressed:shadow-sm"
          onClick={()=>setImageMode(isImage)}>
          {isImage?(zh?'图片':'Image'):(zh?'视频':'Video')}
        </button>)}
      </div>}
      {onImage && <div style={{display:imageMode?undefined:"none"}}>
        <p className="mb-4 text-sm text-neutral-600">{zh?'添加图片后，在搜索框里选择设计类型。':'Attach an image, then choose a design shortcut in the search bar.'}</p>
        {user?.user_id ? <ReferenceImageUpload key={imageVersion} hideLabel variant="compact" onPreviewChange={url=>{if(imageVersion!==imageEpoch.current)return;if(imagePreview.current)URL.revokeObjectURL(imagePreview.current);imagePreview.current=url||""}}
          onUploadingChange={busy=>{if(imageVersion===imageEpoch.current)setImageBusy(busy)}} onChange={url=>{
            if(imageVersion===imageEpoch.current)setImageUrl(url);
          }}/> : <ButtonNormal onClick={()=>requestSignIn('image')} className="w-full">{zh?'登录后上传图片':'Sign in to upload an image'}</ButtonNormal>}
        {imageUrl&&<ButtonNormal disabled={imageBusy} className="mt-4 w-full" onClick={()=>{onImage(imageUrl,imagePreview.current);imagePreview.current='';close();}}>{zh?'添加到搜索栏 →':'Add to search bar →'}</ButtonNormal>}
      </div>}
      <div style={{display:imageMode?"none":undefined}} className="w-full min-w-0">
      <p className="mb-5 text-sm leading-relaxed text-[var(--c2)]">{zh?'上传一次，再选择任务。确认设置和积分后才开始生成。':'Upload once, then choose a task. Generation starts only after you review settings and credits.'}</p>
      {!uploaded&&!file&&<>
        <VideoSourceTabs value={inputMode} onChange={changeMode} disabled={busy} zh={zh}/>
        {inputMode==='file'&&!busy&&<Upload compact acceptedKinds="video" onUploaded={()=>{}} onFileSelected={selectFile} onUploadError={message=>setError(message)} />}
        {inputMode==='camera'&&open&&!imageMode&&user?.user_id&&<>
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
      {preview&&<video ref={videoPreview} className="w-full h-48 object-contain rounded-2xl bg-black mb-6" src={preview} controls preload="metadata" onLoadedMetadata={e=>{const n=e.currentTarget.duration;if(Number.isFinite(n)&&n>0)setSeconds(n);}} onError={()=>setError(zh?'无法预览或读取时长，请尝试 MP4 视频。':'Cannot read this video. Try an MP4 file.')} />}
      {busy&&<p role="status" className="my-4 text-sm">{zh?'正在上传视频…':'Uploading video…'}</p>}
      {!uploaded&&!user?.user_id&&<ButtonNormal onClick={()=>requestSignIn('video')} className="mt-4 w-full">{zh?'登录后继续':'Sign in to continue'}</ButtonNormal>}
      {!uploaded&&file&&!busy&&error&&user?.user_id&&<ButtonNormal onClick={()=>void upload()} className="mt-4 w-full">{zh?'重试上传':'Retry upload'}</ButtonNormal>}
      {uploaded&&<>
        <p role="status" className="mt-4 text-sm text-neutral-600">{seconds>0?(autoSettings?(zh?'正在打开任务设置…':'Opening task settings…'):(zh?'选择任务':'Choose a task')):(zh?'正在读取视频时长…':'Reading video duration…')}</p>
        {!autoSettings&&<div className="mt-4 grid gap-2">{VIDEO_TASKS.map(t=><button type="button" key={t.id} aria-pressed={selected===t.id} onClick={()=>setSelected(t.id)} className="rounded-xl border border-neutral-300 p-3 text-left text-sm aria-pressed:border-blue-600 aria-pressed:bg-blue-50">{zh?t.zh:t.en}</button>)}</div>}
        {(error||!autoSettings)&&<ButtonNormal disabled={seconds<=0||(!autoSettings&&!selected)} onClick={proceed} className="mt-5 flex w-full items-center justify-center gap-2">{autoSettings?(zh?'重试打开设置':'Retry opening settings'):(zh?'继续设置与报价':'Continue to settings and quote')}<ArrowRight size={16} aria-hidden="true" /></ButtonNormal>}
      </>}
      {error&&<p role="alert" className="mt-3 text-red-600">{error}</p>}
      </div>
    </Modal>}
  </>;
}

export default function VideoMaterialEntry(props: Parameters<typeof VideoMaterialEntryV2>[0]) {
  const experiment = useVideoTaskExperiment();
  const { track } = useTracking();
  const surface = props.variant === 'hero' ? 'homepage' : props.variant === 'sidebar' ? 'sidebar' : 'plus';
  const { assignment } = experiment;
  return (
    <VideoMaterialEntryV2
      {...props}
      autoSettings={assignment.variant === 'treatment'}
      onOpen={() => {
        experiment.expose(surface);
        props.onOpen?.();
      }}
      onAuthResumed={() => experiment.expose(surface)}
      onStage={(stage, source) => {
        if (!/^(open(?::(?:hero|sidebar))?|auth-required:(?:image|video)|auth-resumed|file-selected|source:(?:file|camera|youtube)|upload-(?:start|success|error)|handoff:settings)$/.test(stage)) return;
        const detail = `${surface}:${source}:${stage}`;
        if (assignment.eligible) {
          trackVideoTaskEvent('material', assignment.variant, detail);
        } else {
          track({ contentId: `video-entry:anonymous:${detail}`, contentType: 'menu_link', actionType: 'click' });
        }
      }}
    />
  );
}
