"use client";
import { Upload, Video, Youtube } from 'lucide-react';
export type VideoSource = 'file' | 'camera' | 'youtube';
export default function VideoSourceTabs({value,onChange,disabled=false,zh=false}:{value:VideoSource;onChange:(value:VideoSource)=>void;disabled?:boolean;zh?:boolean}) {
 return <div className="mb-5 grid w-full grid-cols-3 gap-1 rounded-xl bg-[rgba(var(--c1-rgb),0.04)] p-1" role="group" aria-label={zh?'视频来源':'Video source'}>
 {(['file','camera','youtube'] as const).map(mode=>{const Icon=mode==='file'?Upload:mode==='camera'?Video:Youtube;return <button key={mode} type="button" disabled={disabled} aria-pressed={value===mode} onClick={()=>onChange(mode)} className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg px-2 py-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[var(--p-blue)] disabled:opacity-50 sm:flex-row ${value===mode?'bg-white text-[var(--p-blue)] shadow-sm':'text-[var(--c2)] hover:bg-white/60'}`}><Icon size={17} aria-hidden="true"/>{mode==='file'?(zh?'上传视频':'Upload file'):mode==='camera'?(zh?'录制视频':'Record video'):'YouTube'}</button>})}
 </div>;
}
