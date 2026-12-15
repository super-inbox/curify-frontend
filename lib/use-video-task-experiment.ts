'use client';
import {useEffect,useState} from 'react';
import {useAtomValue} from 'jotai';
import {userAtom} from '@/app/atoms/atoms';
import {trackEvent} from '@/services/useTracking';
import {assignVideoTask,VIDEO_TASK_EXPERIMENT,type VideoTaskArm} from './video-task-experiment';
export function trackVideoTaskEvent(stage:string,variant:VideoTaskArm,metadata:Record<string,unknown>={}) {
  try {trackEvent({contentId:`${VIDEO_TASK_EXPERIMENT}:${stage}:${variant}`,contentType:'menu_link',actionType:stage==='created'?'generate':'view',eventMetadata:{experiment:VIDEO_TASK_EXPERIMENT,variant,...metadata}});}catch{/* Analytics cannot prevent upload or delivery. */}
}
export function useVideoTaskExperiment() {
  const user=useAtomValue(userAtom);
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  const assignment=assignVideoTask(ready?user?.user_id:null);
  return {ready,assignment,expose:(surface:string)=>{if(assignment.eligible)trackVideoTaskEvent('exposure',assignment.variant,{surface,...assignment});}};
}
