'use client';
import {openWorkspaceStudio,taskFromDirection} from '@/lib/workspaceStudio';
import {useEffect,useRef,useState} from 'react';
import {useAtom,useAtomValue,useSetAtom} from 'jotai';
import {toCdnUrl} from '@/app/[locale]/_components/CdnImage';
import Modal from '@/app/[locale]/_components/Modal';
import ReferenceImageUpload from '@/app/[locale]/_components/ReferenceImageUpload';
import {drawerAtom,modalAtom,topUpContextAtom,userAtom} from '@/app/atoms/atoms';
import type {SearchGenerationDirection} from '@/lib/searchGenerationPlan';
import {freeformGenerateService} from '@/services/freeformGenerate';

import {authService} from '@/services/auth';
import {useTracking} from '@/services/useTracking';
import {IMAGE_GENERATION_CREDITS} from '@/lib/pricing';

type Config={requiresImage:boolean;credits:number;parameters:{name:string;label?:string}[]};
function SelectionSummary({item,index,config,zh}:{item:SearchGenerationDirection;index:number;config?:Config;zh:boolean}) {
 const web=item.kind==='web_reference';
 const src=web
   ? (item.reference_image_url?.startsWith('/api/search-reference-image?token=') ? item.reference_image_url : undefined)
   : item.og_image ? toCdnUrl(item.og_image) : undefined;
 const [failed,setFailed]=useState<string>();
 const label=web?(zh?'网页参考':'Web reference'):item.preview_kind==='template_sample'?(zh?'模板示例':'Template sample'):(zh?'模板':'Template');
 return <header className="flex items-center gap-3">
   {src&&failed!==src&&<img src={src} alt="" className="h-16 w-14 shrink-0 rounded-lg bg-neutral-100 object-contain" onError={()=>setFailed(src)}/>}
   <div className="min-w-0 text-sm">
     <p className="font-semibold text-purple-700">{index+1}. {label}{config&&(zh?` · 1 张 · ${config.credits} 积分`:` · 1 image · ${config.credits} credits`)}</p>
     <p className="break-words text-xs text-neutral-600">{item.title.replace(/^Nano Banana Prompt:\s*|\s*\| Curify AI$/g,"")}</p>
     {config?.requiresImage&&<p className="font-medium">{zh?'此模板需要上传主体图片。':'Subject image required for this template.'}</p>}
   </div>
 </header>
}

export default function SearchMaterialBatch({directions,query,locale,onClose}:{directions:SearchGenerationDirection[];query:string;locale:string;onClose:()=>void}) {
 const zh=locale.startsWith('zh');
 const [user,setUser]=useAtom(userAtom);const drawer=useAtomValue(drawerAtom);const modal=useAtomValue(modalAtom);
 const setDrawer=useSetAtom(drawerAtom);const setModal=useSetAtom(modalAtom);const setTopUp=useSetAtom(topUpContextAtom);
 const [configs,setConfigs]=useState<Config[]>([]);const [version,setVersion]=useState(0);
 const [params,setParams]=useState(directions.map(d=>({...d.params})));
 const [subject,setSubject]=useState<string|null>(null);const [preview,setPreview]=useState<string|null>(null);
 const [uploading,setUploading]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');

 const lock=useRef(false);const {track}=useTracking();
 const event=(stage:string)=>track({contentId:`search-material-batch::${stage}::${directions.map(d=>d.template_id).join(',')}`,contentType:'nano_inspiration_reproduce_section',actionType:'click'});
 useEffect(()=>()=>{if(preview?.startsWith('blob:'))URL.revokeObjectURL(preview)},[preview]);
 useEffect(()=>{let alive=true;setError('');Promise.all(directions.map(async d=>{
   if(d.kind==='web_reference')return {requiresImage:false,credits:IMAGE_GENERATION_CREDITS,parameters:[]};
   const r=await fetch(`/api/search-material-config?id=${encodeURIComponent(d.template_id)}&locale=${encodeURIComponent(locale)}`);
   if(!r.ok)throw Error(zh?'无法读取制作选项，请重试。':'Could not load production options. Please retry.');return r.json() as Promise<Config>;
 })).then(c=>{if(alive)setConfigs(c)}).catch(e=>{if(alive)setError(e.message)});return ()=>{alive=false}},[directions,locale,version,zh]);
 const ready=configs.length===directions.length;
 const required=configs.some(c=>c.requiresImage);

 const valid=ready&&!uploading&&(!required||!!subject)&&configs.every((c,i)=>c.parameters.every(p=>params[i][p.name]?.trim()));

 const credits=configs.reduce((sum,c)=>sum+c.credits,0);
 const balance=(user?.non_expiring_credits??0)+(user?.expiring_credits??0);

 const paywall=(available:number)=>{track({contentId:"paywall:search-material-batch",contentType:"topic_capsule",actionType:"click"});setTopUp({required:credits,available,jobLabel:zh?'本批生成':'This batch',surface:'search-material-batch'});setModal('topup');event('credits_required')};
 async function generate(){
  if(lock.current||!valid||!directions.length)return;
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
   openWorkspaceStudio(locale,{mode:"execute",source:"search",title:query,subject:subject||undefined,
     tasks:directions.map((direction,index)=>({...taskFromDirection(direction),params:params[index],requiresImage:configs[index].requiresImage,prompt:query}))});
  }catch(e){setError(e instanceof Error?e.message:'Generation failed.')}finally{lock.current=false;setBusy(false)}
 }
 return <Modal title={zh?'制作已选效果':'Create selected designs'} open={!drawer&&!modal} onClose={()=>{if(!busy)onClose()}}>
  <div className="space-y-4">
   <p className="text-sm text-neutral-600">{zh?`已选 ${directions.length} 项，每项单独生成 1 张。`:directions.length===1?"Customize your design.":`${directions.length} designs selected. Each creates a separate image.`}</p>
   <fieldset disabled={busy} className="space-y-3 disabled:opacity-70">
    {directions.map((d,i)=><section key={d.template_id} className="space-y-2">
      <SelectionSummary item={d} index={i} config={configs[i]} zh={zh}/>
      {configs[i]?.parameters.map(p=><label key={p.name} className="block text-sm font-semibold">{p.label??p.name}<input className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 font-normal" value={params[i][p.name]??''} onChange={e=>setParams(current=>current.map((v,n)=>n===i?{...v,[p.name]:e.target.value}:v))}/></label>)}
      {d.kind==='web_reference'&&<p className="mt-2 text-xs text-neutral-600">{subject?(zh?'保留你的主体，借鉴参考图的光线与构图。':'Preserve your subject; borrow the reference lighting and composition.'):query}</p>}
     </section>)}
    <ReferenceImageUpload value={preview} onPreviewChange={setPreview} onChange={setSubject} onUploadingChange={setUploading} variant="compact" required={required} optionalLabel={zh?'（选填）':'(optional)'} label={zh?'我的主体图片':'My subject image'} signInLabel={zh?'登录后上传图片':'Sign in to upload an image'} hint={required?(zh?'已选模板需要主体图片。':'A selected template requires a subject image.'):(zh?'不上传也可生成；上传后，将你的产品或人物用于每个效果。':'Generate without uploading, or use your product or person in every design.')} />
   </fieldset>

   {error&&<p role="alert" className="text-sm text-red-700">{error}{!ready&&<button onClick={()=>setVersion(v=>v+1)} className="ml-2 cursor-pointer underline">{zh?'重试':'Retry'}</button>}</p>}
   {ready?<p className="text-sm font-semibold text-purple-700">{zh?`合计 ${directions.length} 张 · ${credits} 积分 · 可用 ${balance}`:`Total: ${directions.length} ${directions.length===1?"image":"images"} · ${credits} credits · Available ${balance}`}</p>:<p>{zh?'正在读取制作选项…':'Loading production options…'}</p>}
   {ready&&!!directions.length&&<button disabled={!valid||busy} onClick={generate} className="w-full cursor-pointer rounded-xl bg-[var(--p-blue)] px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{busy?(zh?'正在制作…':'Creating…'):(zh?`生成 ${directions.length} 张 · ${credits} 积分`:`Generate ${directions.length} ${directions.length===1?"image":"images"} · ${credits} credits`)}</button>}

  </div>
 </Modal>
}
