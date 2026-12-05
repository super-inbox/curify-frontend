/** Successful result cache with in-flight fan-out and history replay. A caller
 * disconnecting only detaches that listener; it cannot cancel other callers. */
export function createProgressiveResultCache<T,P=never>(ttlMs:number,maxEntries:number){
 const values=new Map<string,{expires:number;value:T[]}>();
 const pending=new Map<string,{history:T[];listeners:Set<(item:T)=>void>;progressListeners:Set<(p:P)=>void>;latestProgress?:P;promise:Promise<T[]>}>();
 const deliver=(listener:(item:T)=>void,item:T)=>{try{listener(structuredClone(item));}catch{/* disconnected consumer */}};
 return async(key:string,load:(emit:(item:T)=>void,progress:(value:P)=>void)=>Promise<T[]>,listener?:(item:T)=>void,signal?:AbortSignal,onProgress?:(p:P)=>void):Promise<T[]>=>{
  const hit=values.get(key);
  if(hit&&hit.expires>Date.now()){if(listener&&!signal?.aborted)hit.value.forEach(item=>deliver(listener,item));return structuredClone(hit.value);}
  values.delete(key);
  let job=pending.get(key);
  if(!job){
   const state={history:[] as T[],listeners:new Set<(item:T)=>void>(),progressListeners:new Set<(p:P)=>void>(),latestProgress:undefined as P|undefined,promise:Promise.resolve([] as T[])};
   state.promise=Promise.resolve().then(()=>load(item=>{state.history.push(structuredClone(item));for(const l of state.listeners)deliver(l,item);},value=>{state.latestProgress=structuredClone(value);for(const l of state.progressListeners)try{l(structuredClone(value));}catch{}})).then(value=>{
    if(value.length){if(values.size>=maxEntries)values.delete(values.keys().next().value!);values.set(key,{expires:Date.now()+ttlMs,value:structuredClone(value)});}return value;
   }).finally(()=>pending.delete(key));
   job=state;pending.set(key,job);
  }
  const detach=()=>{if(listener)job!.listeners.delete(listener);if(onProgress)job!.progressListeners.delete(onProgress);};
  if(listener&&!signal?.aborted){job.listeners.add(listener);job.history.forEach(item=>deliver(listener,item));signal?.addEventListener('abort',detach,{once:true});}
  if(onProgress&&!signal?.aborted){job.progressListeners.add(onProgress);if(job.latestProgress!==undefined)try{onProgress(structuredClone(job.latestProgress));}catch{/* disconnected consumer */}if(!listener)signal?.addEventListener('abort',detach,{once:true});}
  try{return structuredClone(await job.promise);}finally{detach();signal?.removeEventListener('abort',detach);}
 };
}
