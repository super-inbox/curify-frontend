'use client';
import {useEffect,useRef,useState} from 'react';
/** Query parameters arrive after hydration on static template pages. Apply late
 * seeds only to untouched fields, without remounting uploads/results. */
export function useTemplateParameterForm(templateId:string,defaults:Record<string,string>,initial:Record<string,string>,overrides?:Record<string,string>){
 const previousOverrides=useRef(overrides);
 const edited=useRef(new Set<string>());const identity=useRef(templateId);
 const nonempty=(values:Record<string,string>)=>Object.fromEntries(Object.entries(values).filter(([,v])=>typeof v==='string'&&v.trim()));
 const [form,setForm]=useState<Record<string,string>>(()=>({...defaults,...nonempty(initial),...overrides}));
 useEffect(()=>{
  const changed=identity.current!==templateId;
  if(changed){identity.current=templateId;edited.current.clear();}
  const overrideChanged=previousOverrides.current!==overrides;
  previousOverrides.current=overrides;
  setForm(current=>{
   const next={...defaults,...(changed?{}:current)};
   for(const [key,value] of Object.entries(nonempty(initial)))if(!edited.current.has(key)&&!(key in (overrides??{})))next[key]=value;
   if(changed||overrideChanged)Object.assign(next,overrides);
   return Object.keys(next).length===Object.keys(current).length&&Object.keys(next).every(k=>next[k]===current[k])?current:next;
  });
 },[templateId,defaults,initial,overrides]);
 const changeField=(key:string,value:string)=>{edited.current.add(key);setForm(current=>({...current,[key]:value}));};
 return {form,changeField};
}
