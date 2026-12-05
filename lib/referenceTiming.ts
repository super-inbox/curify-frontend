import {searchProviderFailure} from './searchProviderFailure';
export type ReferenceTiming = {stage:string;startMs:number;durationMs:number;ok:boolean;failureReason?:string;source?:number;image?:number};
export type ReferenceTimer = <T>(stage:string,work:()=>Promise<T>,meta?:{source?:number;image?:number})=>Promise<T>;
export function createReferenceTimer(start:number,events:ReferenceTiming[]):ReferenceTimer {
 return async(stage,work,meta)=>{const at=Date.now();let ok=false;let failureReason:string|undefined;try{const value=await work();ok=true;return value;}catch(error){failureReason=searchProviderFailure(error,"reference_stage_failed");throw error;}finally{events.push({stage,startMs:at-start,durationMs:Date.now()-at,ok,...(failureReason?{failureReason}:{}),...meta});}};
}
