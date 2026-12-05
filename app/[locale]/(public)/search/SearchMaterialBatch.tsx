'use client';
import {useEffect,useRef,useState} from 'react';
import {useAtom,useAtomValue,useSetAtom} from 'jotai';
import Modal from '@/app/[locale]/_components/Modal';
import ReferenceImageUpload from '@/app/[locale]/_components/ReferenceImageUpload';
import {drawerAtom,modalAtom,topUpContextAtom,userAtom} from '@/app/atoms/atoms';
import type {SearchGenerationDirection} from '@/lib/searchGenerationPlan';
import {generateWithOwnMaterial} from '@/services/searchOwnMaterial';
import {startReferenceGeneration,type SearchGenerationBatchItem,isFatalSearchGenerationError} from '@/services/searchGenerationBatch';
import {freeformGenerateService} from '@/services/freeformGenerate';
import {pollNanoResult} from '@/services/pollNanoResult';
import {authService} from '@/services/auth';
import {useTracking} from '@/services/useTracking';
import {IMAGE_GENERATION_CREDITS} from '@/lib/pricing';

type Config={requiresImage:boolean;credits:number;parameters:{name:string;label?:string}[]};
export default function SearchMaterialBatch({directions,query,locale,onClose,onUpdate}:{directions:SearchGenerationDirection[];query:string;locale:string;onClose:()=>void;onUpdate:(item:SearchGenerationBatchItem)=>void}) {
 const zh=locale.startsWith('zh');
 const [user,setUser]=useAtom(userAtom);const drawer=useAtomValue(drawerAtom);const modal=useAtomValue(modalAtom);
 const setDrawer=useSetAtom(drawerAtom);const setModal=useSetAtom(modalAtom);const setTopUp=useSetAtom(topUpContextAtom);
 const [configs,setConfigs]=useState<Config[]>([]);const [version,setVersion]=useState(0);
 const [params,setParams]=useState(directions.map(d=>({...d.params})));
 const [subject,setSubject]=useState<string|null>(null);const [preview,setPreview]=useState<string|null>(null);
 const [uploading,setUploading]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const [items,setItems]=useState<SearchGenerationBatchItem[]>(directions.map(d=>({...d,status:'pending'})));
 const itemsRef=useRef(items);const lock=useRef(false);const {track}=useTracking();
 const event=(stage:string)=>track({contentId:`search-material-batch::${stage}::${directions.map(d=>d.template_id).join(',')}`,contentType:'nano_inspiration_reproduce_section',actionType:'click'});
 useEffect(()=>()=>{if(preview?.startsWith('blob:'))URL.revokeObjectURL(preview)},[preview]);
 useEffect(()=>{let alive=true;setError('');Promise.all(directions.map(async d=>{
   if(d.kind==='web_reference')return {requiresImage:false,credits:IMAGE_GENERATION_CREDITS,parameters:[]};
   const r=await fetch(`/api/search-material-config?id=${encodeURIComponent(d.template_id)}&locale=${encodeURIComponent(locale)}`);
   if(!r.ok)throw Error(zh?'无法读取制作选项，请重试。':'Could not load production options. Please retry.');return r.json() as Promise<Config>;
 })).then(c=>{if(alive)setConfigs(c)}).catch(e=>{if(alive)setError(e.message)});return ()=>{alive=false}},[directions,locale,version,zh]);
 const ready=configs.length===directions.length;
 const required=configs.some(c=>c.requiresImage);
 const frozen=items.some(i=>i.projectId||i.status==='completed');
 const valid=ready&&!uploading&&(!required||!!subject)&&configs.every((c,i)=>c.parameters.every(p=>params[i][p.name]?.trim()));
 const remaining=items.filter(i=>i.status!=='completed');
 const credits=configs.reduce((sum,c,i)=>sum+(items[i].status==='completed'||items[i].projectId?0:c.credits),0);
 const balance=(user?.non_expiring_credits??0)+(user?.expiring_credits??0);
 const update=(index:number,patch:Partial<SearchGenerationBatchItem>)=>{const next=itemsRef.current.map((item,i)=>i===index?{...item,...patch}:item);itemsRef.current=next;setItems(next);onUpdate(next[index]);};
 const paywall=(available:number)=>{setTopUp({required:credits,available,jobLabel:zh?'本批生成':'This batch',surface:'search-material-batch'});setModal('topup');event('credits_required')};
 async function generate(){
  if(lock.current||!valid||!remaining.length)return;
  if(!user){setDrawer('signin');event('auth_required');return}
  lock.current=true;setBusy(true);setError('');
  try{
   const profile=await authService.getProfile();if(profile)setUser(profile);
   const available=profile?(profile.non_expiring_credits??0)+(profile.expiring_credits??0):balance;
   if(available<credits){paywall(available);return}
   // Validate dual-image support before submitting any part of a mixed batch.
   if(subject&&directions.some(d=>d.kind==='web_reference')){
    const caps=await freeformGenerateService.capabilities();
    if(!caps.subject_and_style||caps.credits_per_image!==IMAGE_GENERATION_CREDITS)throw Error(zh?'主体与参考图制作暂不可用或价格已变化，请稍后重试。':'Subject + reference generation is unavailable or its price changed. Please retry later.');
   }
   event('submit');
   for(let i=0;i<directions.length;i++){
    const previous=itemsRef.current[i];if(previous.status==='completed')continue;
    update(i,{status:'generating',error:undefined});
    try{
     let id=previous.projectId;let url:string|undefined;
     if(!id){
      const d=directions[i];const response=d.kind==='web_reference'&&!subject
       ? await startReferenceGeneration(d)
       : await generateWithOwnMaterial({direction:d,subject:subject??undefined,params:params[i],brief:query,styleParts:['lighting','composition'],locale,requiresImage:configs[i].requiresImage,quotedCredits:configs[i].credits});
      if(!response.success)throw Error(response.message||'Could not create project.');
      url='signed_url' in response && typeof response.signed_url==='string'?response.signed_url:undefined;id=response.project_id;
      if(id)update(i,{projectId:id});
      if(!url&&!id)throw Error('No project ID returned.');
     }
     if(!url&&id)url=await pollNanoResult(id);
     update(i,{status:'completed',resultUrl:url});event('item_success');
    }catch(e){
     const message=e instanceof Error?e.message:'Generation failed.';update(i,{status:'failed',error:message});event('item_failure');
     if(isFatalSearchGenerationError(e))break;
    }
   }
   await authService.getProfile().then(p=>{if(p)setUser(p)}).catch(()=>{});
  }catch(e){setError(e instanceof Error?e.message:'Generation failed.')}finally{lock.current=false;setBusy(false)}
 }
 return <Modal title={zh?'制作已选效果':'Create selected designs'} open={!drawer&&!modal} onClose={()=>{if(!busy)onClose()}}>
  <div className="space-y-4">
   <p className="text-sm text-neutral-600">{zh?`已选择 ${directions.length} 个效果。上传一次素材，可用于本批所有效果。`:`${directions.length} designs selected. Upload once to use your material across this batch.`}</p>
   <fieldset disabled={busy||frozen} className="space-y-3 disabled:opacity-70">
    <ReferenceImageUpload value={preview} onPreviewChange={setPreview} onChange={setSubject} onUploadingChange={setUploading} variant="compact" required={required} optionalLabel={zh?'（选填）':'(optional)'} label={zh?'我的主体图片':'My subject image'} signInLabel={zh?'登录后上传图片':'Sign in to upload an image'} hint={required?(zh?'已选模板需要主体图片。':'A selected template requires a subject image.'):(zh?'不上传也可生成；上传后，将你的产品或人物用于每个效果。':'Generate without uploading, or use your product or person in every design.')} />
    {directions.map((d,i)=><details key={d.template_id} className="rounded-xl border border-purple-100 bg-purple-50 p-3"><summary className="cursor-pointer text-sm font-semibold">{d.title}</summary>
      {configs[i]?.parameters.map(p=><label key={p.name} className="mt-2 block text-sm">{p.label??p.name}<input className="mt-1 w-full rounded-lg border bg-white px-3 py-2" value={params[i][p.name]??''} onChange={e=>setParams(current=>current.map((v,n)=>n===i?{...v,[p.name]:e.target.value}:v))}/></label>)}
      {d.kind==='web_reference'&&<p className="mt-2 text-xs text-neutral-600">{subject?(zh?'保留你的主体，借鉴参考图的光线与构图。':'Preserve your subject; borrow the reference lighting and composition.'):query}</p>}
     </details>)}
   </fieldset>
   {items.map(item=>(item.status!=='pending')&&<div key={item.template_id} className="text-sm"><p>{item.title} · {zh?({generating:'正在生成',completed:'已完成',failed:'失败',stopped:'已停止'} as Record<string,string>)[item.status]:item.status}</p>{item.error&&<p role="alert" className="text-red-700">{item.error}</p>}{item.resultUrl&&<a href={item.resultUrl} target="_blank" rel="noopener noreferrer" download className="text-purple-700 underline">{zh?'下载图片':'Download image'}</a>}</div>)}
   {error&&<p role="alert" className="text-sm text-red-700">{error}{!ready&&<button onClick={()=>setVersion(v=>v+1)} className="ml-2 cursor-pointer underline">{zh?'重试':'Retry'}</button>}</p>}
   {ready?<p className="text-sm font-semibold text-purple-700">{zh?`本次待提交：${credits} 积分 · 可用 ${balance}`:`New submissions: ${credits} credits · Available ${balance}`}</p>:<p>{zh?'正在读取制作选项…':'Loading production options…'}</p>}
   {!!remaining.length&&<button disabled={!valid||busy} onClick={generate} className="w-full cursor-pointer rounded-xl bg-[var(--p-blue)] px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{busy?(zh?'正在制作…':'Creating…'):frozen?(zh?'继续未完成任务':'Continue unfinished tasks'):(zh?`生成 ${directions.length} 张 · ${credits} 积分`:`Generate ${directions.length} images · ${credits} credits`)}</button>}
   {frozen&&<a href={`/${locale}/workspace`} className="block text-center text-sm text-purple-700 underline">{zh?'打开工作区':'Open Workspace'}</a>}
  </div>
 </Modal>
}
