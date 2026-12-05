export type ReferenceTiming = {stage:string;startMs:number;durationMs:number;ok:boolean;source?:number;image?:number};
export type ReferenceTimer = <T>(stage:string,work:()=>Promise<T>,meta?:{source?:number;image?:number})=>Promise<T>;
export function createReferenceTimer(start:number,events:ReferenceTiming[]):ReferenceTimer {
 return async(stage,work,meta)=>{const at=Date.now();let ok=false;try{const value=await work();ok=true;return value;}finally{events.push({stage,startMs:at-start,durationMs:Date.now()-at,ok,...meta});}};
}
