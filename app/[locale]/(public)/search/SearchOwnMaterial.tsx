'use client';

import {searchContext, sessionId, searchEvent} from "@/lib/journey";
import {useEffect, useRef, useState} from 'react';
import {useAtom, useAtomValue, useSetAtom} from 'jotai';
import {Loader2} from 'lucide-react';
import Modal from '@/app/[locale]/_components/Modal';
import ReferenceImageUpload from '@/app/[locale]/_components/ReferenceImageUpload';
import {toCdnUrl} from '@/app/[locale]/_components/CdnImage';
import {drawerAtom, modalAtom, topUpContextAtom, userAtom} from '@/app/atoms/atoms';
import type {SearchGenerationDirection} from '@/lib/searchGenerationPlan';
import {freeformGenerateService} from '@/services/freeformGenerate';
import {generateWithOwnMaterial} from '@/services/searchOwnMaterial';
import {pollNanoResult} from '@/services/pollNanoResult';
import {authService} from '@/services/auth';
import {useTracking} from '@/services/useTracking';
import {navigateToAwaitingCredits} from '@/lib/awaitingCredits';

type Parameter = {name:string;label?:string;type?:string;options?:unknown};
type Config = {supportsSubject?:boolean;requiresImage:boolean;parameters:Parameter[];credits:number};
const field = 'w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';
const button = 'w-full cursor-pointer rounded-xl bg-[var(--p-blue)] px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50';

export default function SearchOwnMaterial({direction,query,locale,onClose}: {
  direction:SearchGenerationDirection;query:string;locale:string;onClose:()=>void;
}) {
  const zh = locale.startsWith('zh');
  const web = direction.kind === 'web_reference';
  const [user,setUser] = useAtom(userAtom);
  const [drawer,setDrawer] = useAtom(drawerAtom);
  const globalModal = useAtomValue(modalAtom);
  const setModal = useSetAtom(modalAtom);
  const setTopUp = useSetAtom(topUpContextAtom);
  const [config,setConfig] = useState<Config|null>(null);
  const [configError,setConfigError] = useState(false);
  const [configVersion,setConfigVersion] = useState(0);
  const [params,setParams] = useState({...direction.params});
  const [brief,setBrief] = useState(query);
  const [subject,setSubject] = useState<string|null>(null);
  const [subjectPreview,setSubjectPreview] = useState<string|null>(null);
  const [uploading,setUploading] = useState(false);
  const [parts,setParts] = useState(['lighting','composition']);
  const [busy,setBusy] = useState(false);
  const [project,setProject] = useState<string|null>(null);
  const [result,setResult] = useState<string|null>(null);
  const [error,setError] = useState('');
  const lock = useRef(false);
  const {track} = useTracking();
  const event = (stage:string) => track({contentId:`search-own-material::${stage}::${direction.template_id}`,contentType:'nano_inspiration_reproduce_section',actionType:stage === 'download' ? 'download' : 'click'});
  // Upload owns the local object URL; retain it while auth/top-up temporarily
  // hides the modal, then release it when replaced or the flow is closed.
  useEffect(() => () => {if (subjectPreview?.startsWith('blob:')) URL.revokeObjectURL(subjectPreview);}, [subjectPreview]);
  const eventRef = useRef(event); eventRef.current = event;
  useEffect(() => {eventRef.current('open');}, []);
  useEffect(() => {
    let alive=true;
    setConfigError(false);
    const request = web ? freeformGenerateService.capabilities().then(c => {
      if (!(c.credits_per_image > 0)) throw new Error('Unavailable');
      return {requiresImage:false,supportsSubject:c.subject_and_style,parameters:[],credits:c.credits_per_image};
    }) : fetch(`/api/search-material-config?id=${encodeURIComponent(direction.template_id)}&locale=${encodeURIComponent(locale)}`)
      .then(async r => {if (!r.ok) throw new Error('Unavailable');return r.json() as Promise<Config>;});
    request.then(c => {if (alive) setConfig(c);}).catch(() => {if(alive) setConfigError(true);});
    return () => {alive=false;};
  }, [web,direction.template_id,locale,configVersion]);
  useEffect(() => {if(config) eventRef.current('quote_view');}, [config]);
  const balance = (user?.non_expiring_credits ?? 0)+(user?.expiring_credits ?? 0);
  const valid = config && !uploading && (!config.requiresImage || !!subject)
    && (web ? brief.trim() && parts.length : config.parameters.every(p => params[p.name]?.trim()));
  const paywall = (available:number) => {
    event('credits_required');
    setTopUp({required:config!.credits,available,jobLabel:zh?'用我的素材制作':'Make with my material',surface:'search-own-material'});
    setModal('topup');
  };
  async function generate() {
    if (lock.current || !config || !valid) return;
    if (!user) {event('auth_required');setDrawer('signin');return;}
    lock.current=true;setBusy(true);setError('');
    try {
      // Resume polling an accepted task; never create a second job after a timeout.
      let id = project;
      if (!id) {
        const profile = await authService.getProfile();
        if (profile) setUser(profile);
        const available = profile ? (profile.non_expiring_credits ?? 0)+(profile.expiring_credits ?? 0) : balance;
        if (available < config.credits) {paywall(available);return;}
        event('submit');
        searchEvent('search_generate_clicked',{kind:'own',count:1});
        const response = await generateWithOwnMaterial({attribution:{...searchContext(),session_id:sessionId(),task_id:crypto.randomUUID()},direction,subject:subject ?? undefined,
          params,brief,styleParts:parts,locale,requiresImage:config.requiresImage,quotedCredits:config.credits});
        if (!response.success) {
          if (/insufficient|not enough.*credit/i.test(response.message ?? '')) {paywall(available);return;}
          throw new Error(response.message || (zh?'创建失败，请重试。':'Could not create project.'));
        }
        if ('signed_url' in response && typeof response.signed_url === 'string' && response.signed_url) {setResult(response.signed_url);event('success');return;}
        if (!response.project_id) throw new Error(zh?'未返回项目编号。':'No project ID returned.');
        id=response.project_id;setProject(id);event('accepted');
      }
      setResult(await pollNanoResult(id));event('success');
      authService.getProfile().then(p=>{if(p)setUser(p);}).catch(()=>{});
    } catch (e) {
      if (navigateToAwaitingCredits(e)) return;
      setError(e instanceof Error ? e.message : (zh?'生成失败。':'Generation failed.'));event('failure');
    } finally {lock.current=false;setBusy(false);}
  }
  return <Modal title={web ? (zh ? '仅用此参考图生成 1 张' : 'Create 1 image with this reference only') : (zh?'用我的素材制作':'Make it with my material')} open={!drawer && !globalModal} onClose={onClose}>
    <div className="space-y-4 pb-1">
      <div className="flex items-center gap-3 rounded-xl bg-purple-50 p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={web ? direction.reference_image_url : toCdnUrl(direction.og_image ?? '/template-preview-unavailable.svg')}
          alt={zh?'参考效果':'Reference effect'} className="h-20 w-20 shrink-0 rounded-lg bg-white object-contain" />
        <div className="min-w-0"><p className="text-xs font-semibold text-purple-700">{zh?'1 · 参考效果':'1 · Reference effect'}</p>
          <p className="mt-1 line-clamp-2 text-sm font-semibold">{direction.title}</p>
          {web && <a href={direction.source_url} target="_blank" rel="noopener noreferrer" className="text-xs text-purple-700 underline">{zh?'查看来源':'View source'} ↗</a>}
        </div>
      </div>
      {configError ? <p role="alert" className="text-sm text-red-700">{zh?'制作服务暂不可用，设置已保留。':'Production service unavailable. Your settings are preserved.'} <button className="cursor-pointer underline" onClick={()=>setConfigVersion(v=>v+1)}>{zh?'重试':'Retry'}</button></p> : !config && <p className="text-sm text-neutral-500">{zh?'正在读取制作选项…':'Loading production options…'}</p>}
      <fieldset hidden={!!result} disabled={busy || !!project} className="space-y-4 disabled:opacity-70">
        <h4 className="text-sm font-semibold">{zh?'2 · 我的素材与设置':'2 · My material & settings'}</h4>
        {(!web || config?.supportsSubject) && <div><ReferenceImageUpload value={subjectPreview} onPreviewChange={setSubjectPreview} label={zh?'主体图片（保留产品或人物）':'Subject image — your product or person'} optionalLabel={zh?"（选填）":"(optional)"} required={config?.requiresImage ?? false} variant="compact"
          onChange={value=>{setSubject(value);if(value)event('subject_uploaded');}} onUploadingChange={setUploading}
          hint={web ? (zh?'不上传时按文字描述和参考图生成。上传后，以你的图片为主体。':'Use your description and the reference, or upload your own subject.') : config?.requiresImage ? (zh?'此模板需要主体图片。':'This template requires a subject image.') : (zh?'上传可选：不上传时按下方参数生成；上传后将使用你的图片作为主体。':'Optional: generate from the parameters below, or upload an image to use as the subject.')}
          signInLabel={zh?'登录后上传图片':'Sign in to upload an image'} /></div>}
        {web ? <>
          <label className="block text-sm">{zh?'想制作什么？':'What would you like to make?'}<textarea maxLength={1500} rows={3} value={brief} onChange={e=>setBrief(e.target.value)} className={`${field} mt-2`} /></label>
          <fieldset><legend className="mb-2 text-sm">{zh?'从参考图借鉴':'Borrow from the reference'}</legend><div className="flex flex-wrap gap-2">
            {(['lighting','composition','palette'] as const).map((part,i)=><label key={part} className="flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-2 text-xs"><input type="checkbox" checked={parts.includes(part)} onChange={e=>setParts(p=>e.target.checked?[...p,part]:p.filter(v=>v!==part))} className="accent-purple-600" />{zh?['光线','构图','配色'][i]:part}</label>)}
          </div></fieldset>
        </> : config?.parameters.map(p=><label key={p.name} className="block text-sm">{p.label ?? p.name}<input value={params[p.name] ?? ''} maxLength={1000} onChange={e=>setParams(v=>({...v,[p.name]:e.target.value}))} className={`${field} mt-1`} /></label>)}
      </fieldset>
      {!result && <div className="space-y-3">
        {config && <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="font-semibold text-purple-700">{zh?'1 张图片 · ':'1 image · '}{config.credits} {zh?'积分':'credits'}</p>
          {user && <p className="text-xs text-neutral-500">{zh?'可用积分：':'Available: '}{balance}</p>}
        </div>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button className={button} disabled={busy || !valid} onClick={generate}>{busy?<span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />{zh?'正在制作…':'Creating…'}</span>: project ? (zh?'查看生成进度（不重复扣费）':'Check progress — no new charge') : !user ? `${zh?'登录后生成':'Sign in to generate'}${config ? ` · ${config.credits} ${zh?'积分':'credits'}` : ''}` : config ? `${zh?'生成':'Generate'} · ${config.credits} ${zh?'积分':'credits'}` : (zh?'生成':'Generate')}</button>
        {project && <a className="block text-center text-sm text-purple-700 underline" href={`/${locale}/workspace`}>{zh?'任务已保存，可在工作区查看':'Project saved — view in Workspace'}</a>}
      </div>}
      {result && <div className="space-y-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={result} alt={zh?'生成结果':'Your generated result'} className="max-h-80 w-full rounded-xl object-contain" />
        <a href={result} download target="_blank" rel="noopener noreferrer" onClick={()=>event('download')} className={`${button} block text-center`}>{zh?'下载图片':'Download image'}</a>
        <a href={`/${locale}/workspace`} className="block text-center text-sm text-purple-700 underline">{zh?'打开工作区':'Open Workspace'}</a>
      </div>}
    </div>
  </Modal>;
}
