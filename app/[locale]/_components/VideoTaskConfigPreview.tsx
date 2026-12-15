'use client';
import {estimateJobCost,getJobUiConfig} from '@/lib/create-job-ui';
import type {VideoTask} from '@/lib/material-video';

/** Read-only hover preview. It never changes a job context or starts a job. */
export default function VideoTaskConfigPreview({task,seconds,zh,onSelect}:{task:VideoTask;seconds:number;zh:boolean;onSelect:()=>void}) {
 const ui=getJobUiConfig(task.job);
 const cost=estimateJobCost(seconds,ui);
 const field='mt-2 w-full rounded-md border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm text-neutral-600';
 return <section aria-label={`${task.en} preview`} className="space-y-4">
  <div><p className="text-sm font-medium">{zh?`预览：${task.zh}`:`Preview: ${task.en}`}</p><p className="mt-1 text-xs text-neutral-500">{zh?'选择任务后可修改配置':'Select this task to edit settings'}</p></div>
  <fieldset disabled className="space-y-4">
   <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
    <label className="text-xs">{task.id==='asl'?(zh?'输入手语':'Input sign language'):(zh?'说话的语言':'Spoken language')}
     <select aria-label="Preview input language" className={field}><option>{task.id==='asl'?'American Sign Language (ASL)':'Auto Detect'}</option></select>
    </label>
    {task.id!=='subtitles'&&<label className="text-xs">{zh?'输出语言':'Output language'}<select aria-label="Preview output language" className={field}><option>{task.id==='asl'?'English':(zh?'选择语言':'Select language')}</option></select></label>}
   </div>
   {task.id==='subtitles'&&<label className="flex items-center gap-2 text-sm"><input type="checkbox"/>{zh?'翻译成另一种语言':'Translate to another language'}</label>}
   {task.id==='asl'&&<label className="block text-xs">{zh?'AI 配音':'AI voiceover'}<select aria-label="Preview AI voiceover" className={field}><option>{zh?'不配音':'None'}</option></select></label>}
   {task.id==='dubbing'&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" defaultChecked/>{zh?'生成目标语言配音':'Generate translated voiceover'}</label>}
  </fieldset>
  <p className="text-xs text-neutral-600">{seconds>0?(zh?`默认配置：${cost} 积分`:`Default settings: ${cost} credits`):(zh?'读取视频时长后报价':'Quote available after reading duration')}</p>
  <button type="button" onClick={onSelect} className="w-full cursor-pointer rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">{zh?'选择这个任务':'Select this task'}</button>
 </section>;
}
