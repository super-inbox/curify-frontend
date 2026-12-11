'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ReferenceImageUpload from './ReferenceImageUpload';
import CdnImage from './CdnImage';
import { useDirectGenerate } from '@/services/useDirectGenerate';
import { useFreeformGenerate } from '@/services/useFreeformGenerate';
import { useTemplateParameterForm } from '@/lib/useTemplateParameterForm';
import { splitTemplateInputs } from '@/lib/template-input-layout';
import { IMAGE_GENERATION_CREDITS } from '@/lib/pricing';
import { CDN_BASE } from '@/lib/constants';
import type { NanoTemplateForDetail } from '@/lib/nano_prompt_utils';

type Props={locale:string;detailHref:string;createHref:string;image:string;onBusy:(busy:boolean)=>void};
export default function BrowsePreviewForm(props:Props){
 const [data,setData]=useState<any>(null);const [error,setError]=useState(false);const [retry,setRetry]=useState(0);
 useEffect(()=>{const controller=new AbortController();setData(null);setError(false);
 fetch(`/api/browse-preview?${new URLSearchParams({path:props.detailHref,locale:props.locale})}`,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setData).catch(e=>{if(e.name!=='AbortError')setError(true)});
 return()=>controller.abort();},[props.detailHref,props.locale,retry]);
 if(error)return <div className="mt-5 text-sm"><p>{props.locale==='zh'?'加载失败，请重试。':'Could not load settings.'}</p><button onClick={()=>setRetry(v=>v+1)} className="mt-2 text-blue-600 underline">{props.locale==='zh'?'重试':'Retry'}</button></div>;
 if(!data)return <p role="status" className="mt-5 text-sm text-neutral-500">{props.locale==='zh'?'正在加载制作设置…':'Loading creation settings…'}</p>;
 return <LoadedForm key={props.detailHref} {...props} data={data}/>;
}
function LoadedForm({data,locale,detailHref,createHref,image,onBusy}:Props&{data:any}){
 const zh=locale==='zh';const template:NanoTemplateForDetail|undefined=data.template;
 const parameters=template?.parameters??[];
 const defaults=useMemo(()=>Object.fromEntries(parameters.map((p:any)=>[p.name,String(p.default??(Array.isArray(p.placeholder)?p.placeholder[0]:p.placeholder)??'')])),[parameters]);
 const initial=useMemo(()=>({...data.initialParams,...Object.fromEntries(new URL(createHref,'http://localhost').searchParams)}),[data.initialParams,createHref]);
 const {form,changeField}=useTemplateParameterForm(template?.template_id??detailHref,defaults,initial);
 const [prompt,setPrompt]=useState(data.prompt?.prompt || data.prompt?.promptText || '');
 const [reference,setReference]=useState<string|null>(null);const [uploading,setUploading]=useState(false);const [result,setResult]=useState('');
 const tracking={contentId:`browse-preview:${template?.template_id??data.prompt?.id}`,contentType:'nano_gallery' as const,viewMode:'cards' as const};
 const direct=useDirectGenerate({templateId:template?.template_id??'',params:form,referenceImageUrl:reference??undefined,tracking,onSuccess:url=>setResult(url)});
 const free=useFreeformGenerate({tracking,onSuccess:url=>setResult(url)});
 const busy=uploading||direct.isGenerating||free.isGenerating;
 useEffect(()=>{onBusy(busy);return()=>onBusy(false)},[busy,onBusy]);
 const split=template ? splitTemplateInputs(template.template_id,parameters) : null;
 const primary=split?.primary??parameters.slice(0,2);const advanced=split?.advanced??parameters.slice(2);
 const required=template?.image_input==='required'||template?.requires_image_upload;
 const unsupported=parameters.some(p=>p.type==='language_pair'||p.type==='daterange')||template?.allow_generation===false;
 const field=(p:any)=><label key={p.name} className="block text-sm font-medium text-neutral-700">{p.label||p.name}{p.type==='select'?<select value={form[p.name]??''} onChange={e=>changeField(p.name,e.target.value)} className="mt-2 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5">{(p.options??[]).map((v:string)=><option key={v}>{v}</option>)}</select>:<textarea rows={p.type==='textarea'?3:2} value={form[p.name]??''} onChange={e=>changeField(p.name,e.target.value)} className="mt-2 w-full resize-y rounded-xl border border-neutral-300 bg-white px-3 py-2.5"/>}</label>;
 if(unsupported)return <Link href={createHref} className="mt-6 block rounded-xl bg-purple-600 px-4 py-3 text-center font-semibold text-white">{zh?'打开完整制作设置':'Open full creation settings'}</Link>;
 return <div className="mt-5 space-y-4">
  {template?primary.map(field):<label className="block text-sm font-medium">{zh?'你想制作什么？':'Your prompt'}<textarea rows={5} value={prompt} onChange={e=>setPrompt(e.target.value)} className="mt-2 w-full rounded-xl border border-neutral-300 bg-white p-3"/></label>}
  {advanced.length>0&&<details><summary className="cursor-pointer text-sm font-semibold text-purple-700">{zh?'高级设置':'Advanced settings'}</summary><div className="mt-3 space-y-3">{advanced.map(field)}</div></details>}
  <ReferenceImageUpload variant="compact" value={reference} onChange={setReference} onUploadingChange={setUploading} required={!!required} label={zh?'你的图片':'Your image'} hint={zh?'上传后使用你的图片作为参考主体。':'Upload your image to use it as the subject reference.'}/>
  <button disabled={busy||!!required&&!reference||!template&&!prompt.trim()} onClick={()=>{if(template)void direct.generate();else void free.generate({prompt,referenceImageUrl:reference??(image.startsWith('http')?image:`${CDN_BASE}${image}`),sourcePromptId:String(data.prompt.id),tracking})}} className="w-full cursor-pointer rounded-xl bg-purple-600 px-4 py-3 font-semibold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50">{busy?(zh?'处理中…':'Working…'):`${zh?'生成':'Generate'} · ${IMAGE_GENERATION_CREDITS} ${zh?'积分':'credits'}`}</button>
  {result&&<div><p className="mb-2 text-sm font-semibold">{zh?'生成结果':'Your result'}</p><a href={result} target="_blank" rel="noreferrer"><CdnImage src={result} alt={zh?'生成结果':'Generated result'} width={400} height={400} className="h-auto w-full rounded-xl"/></a></div>}
 </div>;
}
