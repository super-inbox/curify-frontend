'use client';
import {useEffect,useRef,useState} from 'react';
import {useAtomValue,useSetAtom} from 'jotai';
import {userAtom,drawerAtom} from '@/app/atoms/atoms';
import {useRouter} from 'next/navigation';
import {videoService} from '@/services/video';
import {acceptsUploadFile} from '@/lib/upload-file-types';
import {VIDEO_TASKS,MATERIAL_KEY,suggestVideoTask,type VideoTask} from '@/lib/material-video';
import {useTracking} from '@/services/useTracking';

export default function VideoMaterialEntry({locale}:{locale:string}) {
  const zh=locale==='zh'; const user=useAtomValue(userAtom);const drawer=useSetAtom(drawerAtom);const router=useRouter();
  const {track}=useTracking();const dialog=useRef<HTMLDialogElement>(null);const epoch=useRef(0);
  const [open,setOpen]=useState(false),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(''),[seconds,setSeconds]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(''),[prompt,setPrompt]=useState(''),[selected,setSelected]=useState<VideoTask['id']|null>(null);
  const [uploaded,setUploaded]=useState<{video_id:string;blob_url:string}|null>(null);
  const event=(stage:string)=>track({contentId:`material-video:${stage}`,contentType:'menu_link',actionType:'click'});
  const close=()=>{epoch.current++;setOpen(false);setBusy(false);setFile(null);setPreview('');setUploaded(null);setSeconds(0);setError('');setPrompt('');setSelected(null);};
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
  const choose=(id:VideoTask['id'])=>{setSelected(id);event(`select:${id}`);};
  const proceed=()=>{
    const task=VIDEO_TASKS.find(t=>t.id===selected);if(!task||!uploaded||!user?.user_id)return;
    try{sessionStorage.setItem(MATERIAL_KEY,JSON.stringify({owner:user.user_id,videoId:uploaded.video_id,url:uploaded.blob_url,seconds,task:task.id,createdAt:Date.now()}));}
    catch{setError(zh?'浏览器无法保留素材，请允许站点存储后重试。':'Browser storage is unavailable. Enable site storage and retry.');return;}
    event(`handoff:${task.id}`);window.dispatchEvent(new Event("curify-material-ready"));router.push(`${locale==='en'?'':`/${locale}`}/tools/${task.slug}?material=video`);close();
  };
  const suggested=suggestVideoTask(prompt);
  return <>
    <button type="button" aria-label={zh?'添加视频素材':'Add video material'} title={zh?'用你的视频开始制作':'Start with your video'} onClick={()=>{setOpen(true);event('open');}} className="absolute right-11 rounded-full p-2 text-blue-600 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500"><span aria-hidden className="text-xl leading-none">＋</span></button>
    <dialog ref={dialog} onCancel={close} className="m-auto w-[min(94vw,38rem)] max-h-[90vh] overflow-y-auto rounded-2xl p-6 backdrop:bg-black/40" aria-labelledby="video-material-title">
      <div className="flex items-center justify-between"><h2 id="video-material-title" className="text-xl font-bold">{zh?'用你的视频开始制作':'Start with your video'}</h2><button type="button" aria-label={zh?'关闭':'Close'} onClick={close}>✕</button></div>
      <p className="my-3 text-sm text-gray-600">{zh?'上传一次，再选择任务。确认设置和积分后才开始生成。':'Upload once, then choose a task. Generation starts only after you review settings and credits.'}</p>
      {!uploaded&&<label className="block my-3">{zh?'选择视频':'Choose a video'}<input className="block w-full mt-2" type="file" accept=".mp4,.mov,.webm,.avi,.wmv" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(!f)return;epoch.current++;setSeconds(0);setUploaded(null);setError('');setFile(null);setPreview('');if(!acceptsUploadFile(f,'video')){setError(zh?'请选择支持的视频文件。':'Choose a supported video file.');return;}setFile(f);setPreview(URL.createObjectURL(f));event('file-selected');}}/></label>}
      {preview&&<video className="w-full max-h-56 rounded-lg bg-black" src={preview} controls preload="metadata" onLoadedMetadata={e=>{const n=e.currentTarget.duration;if(Number.isFinite(n)&&n>0)setSeconds(n);}} onError={()=>setError(zh?'无法预览或读取时长，请尝试 MP4 视频。':'Cannot read this video. Try an MP4 file.')} />}
      {!uploaded&&<div className="my-4">{!user?.user_id?<button type="button" onClick={()=>{dialog.current?.close();setOpen(false);drawer('signin');}} className="rounded-lg bg-blue-600 text-white px-4 py-2">{zh?'登录后上传（保留已选视频）':'Sign in to upload (keep selected video)'}</button>:<button type="button" disabled={!file||seconds<=0||busy} onClick={upload} className="rounded-lg bg-blue-600 text-white px-4 py-2 disabled:opacity-50">{busy?(zh?'正在上传…':'Uploading…'):(zh?'上传视频':'Upload video')}</button>}</div>}
      {uploaded&&<>
        <label className="block my-4">{zh?'你想做什么？（选填）':'What would you like to do? (optional)'}<textarea value={prompt} maxLength={1000} className="mt-2 w-full border rounded-lg p-3" onChange={e=>setPrompt(e.target.value)} placeholder={zh?'例如：把手语翻译成英文字幕':'For example: translate ASL into English captions'} /></label>
        <p className="text-sm text-gray-600 mb-3">{zh?'文字用于推荐任务；语言和配音请在下一步确认。没有音轨不代表没有手语。':'Your text helps suggest a task. Confirm language and voice in the next step. Silent video may still contain signing.'}</p>
        {prompt.trim()&&!suggested&&<p className="text-sm mb-2">{zh?'暂时无法确定任务，请从下面选择。':'Please choose a supported task below.'}</p>}
        <div className="grid gap-2">{VIDEO_TASKS.map(t=><button type="button" key={t.id} aria-pressed={selected===t.id} onClick={()=>choose(t.id)} className={`text-left rounded-lg border p-3 ${selected===t.id?'border-blue-600 bg-blue-50':''}`}>{zh?t.zh:t.en}{suggested===t.id&&<span className="ml-2 text-blue-600">{zh?'建议':'Suggested'}</span>}</button>)}</div>
        <button type="button" disabled={!selected} onClick={proceed} className="mt-4 rounded-lg bg-blue-600 text-white px-4 py-2 disabled:opacity-50">{zh?'继续设置与报价':'Continue to settings and quote'}</button>
      </>}
      {error&&<p role="alert" className="mt-3 text-red-600">{error}</p>}
    </dialog>
  </>;
}
