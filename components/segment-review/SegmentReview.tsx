"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Segment } from "@/types/segments";

type Props = { segments: Segment[]; originalUrl: string | null; translatedUrl: string | null; onEdit: (id: number, text: string) => void; onSave: () => void; onRegenerate: () => void; modifiedIds: number[]; status: string };
const stamp = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
export default function SegmentReview(p: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [time, setTime] = useState(0), [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1), [context, setContext] = useState(false);
  const [loop, setLoop] = useState(false), [bounded, setBounded] = useState(false);
  const [tab, setTab] = useState<"original" | "translated">(p.originalUrl ? "original" : "translated");
  const [error, setError] = useState("");
  const seekAfterLoad = useRef(0);
  const rows = useMemo(() => [...p.segments].filter(s => Number.isFinite(s.start) && Number.isFinite(s.end) && s.end > s.start && s.start >= 0).sort((a,b) => a.start-b.start || a.segment_id-b.segment_id), [p.segments]);
  const active = rows.find(s => s.start <= time && time < s.end);
  const chosen = rows.find(s => s.segment_id === selected);
  const sourceMode = tab === "original";
  const gaps = useMemo(() => { const out: {start:number;end:number}[]=[]; let end=0; for(const s of rows){if(s.start-end>.05)out.push({start:end,end:s.start});end=Math.max(end,s.end)} if(duration>end+.05)out.push({start:end,end:duration});return out; }, [rows,duration]);
  function seek(t:number){if(video.current){video.current.currentTime=Math.max(0,Math.min(t, video.current.duration || t));setTime(t)}}
  function pick(s:Segment){video.current?.pause();setBounded(false);setSelected(s.segment_id);seek(s.start)}
  function bounds(){return chosen ? [Math.max(0,chosen.start-(context?1:0)),Math.min(duration||chosen.end,chosen.end+(context?1:0))] : [0,0]}
  async function playSegment(){if(!video.current || !chosen || !sourceMode)return; const [start]=bounds();seek(start);setBounded(true);try{await video.current.play();setError("")}catch{setBounded(false);setError("Playback could not start. Please use the video play control.")}}
  function tick(){const v=video.current;if(!v)return;setTime(v.currentTime);if(bounded && chosen){const [start,end]=bounds();if(v.currentTime>=end){if(loop){v.currentTime=start;void v.play().catch(()=>setError("Playback paused."))}else{v.pause();v.currentTime=end;setBounded(false)}}}}
  useEffect(() => {
    if (!bounded) return;
    let frame = 0;
    const monitor = () => { tick(); frame = requestAnimationFrame(monitor); };
    frame = requestAnimationFrame(monitor);
    return () => cancelAnimationFrame(frame);
  }, [bounded, chosen, loop, context, duration]);
  function switchTab(next:typeof tab){seekAfterLoad.current=video.current?.currentTime||0;video.current?.pause();setBounded(false);setTab(next);setError("")}
  const button="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed";
  return <section className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" aria-label="Video segment review">
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Video source">{(["original","translated"] as const).map(t=><button key={t} className={button+(tab===t?" border-blue-600 text-blue-700 bg-blue-50":"")} aria-pressed={tab===t} disabled={!(t==="original"?p.originalUrl:p.translatedUrl)} onClick={()=>switchTab(t)}>{t==="original"?"Original video":"Translated video"}</button>)}</div>
      <video key={tab} ref={video} src={(sourceMode?p.originalUrl:p.translatedUrl)||undefined} controls playsInline className="aspect-video w-full rounded-xl bg-slate-950" onTimeUpdate={tick} onEnded={()=>{if(bounded&&loop)void playSegment();else setBounded(false)}} onError={()=>setError("Video could not load. Refresh the project to renew its playback link.")} onLoadedMetadata={()=>{const v=video.current!;v.playbackRate=rate;v.currentTime=Math.min(seekAfterLoad.current,v.duration);setTime(v.currentTime);if(sourceMode)setDuration(v.duration)}} />
      {!sourceMode&&<p className="mt-3 text-sm text-amber-800">Captions below use original-video time. A dubbed video may have different timing; segment navigation is available on the original video.</p>}
      <div className="my-4 flex flex-wrap items-center gap-2"><span className="mr-auto font-mono text-sm text-slate-500">{stamp(time)} / {stamp(sourceMode?duration:video.current?.duration||0)}</span><label className="text-sm">Speed <select aria-label="Playback speed" className={button} value={rate} onChange={e=>{const n=Number(e.target.value);setRate(n);if(video.current)video.current.playbackRate=n}}>{[.5,.75,1].map(n=><option key={n} value={n}>{n}×</option>)}</select></label></div>
      <div className="flex flex-wrap items-center gap-3"><button className={button+" border-blue-600 text-blue-700"} disabled={!chosen||!sourceMode} onClick={()=>void playSegment()}>Play segment</button><label className="text-sm"><input type="checkbox" checked={loop} onChange={e=>setLoop(e.target.checked)}/> Loop</label><label className="text-sm"><input type="checkbox" checked={context} onChange={e=>setContext(e.target.checked)}/> ±1s context</label></div>
      {error&&<p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <h3 className="mt-6 mb-2 text-sm font-semibold">Original-video timeline</h3><div className="relative h-9 overflow-hidden rounded-lg bg-slate-100" aria-label="Caption timeline">{duration>0&&rows.map(s=><button key={s.segment_id} disabled={!sourceMode} aria-label={`Select segment ${stamp(s.start)}`} title={`${stamp(s.start)}–${stamp(s.end)}`} onClick={()=>pick(s)} className={`absolute top-1 h-7 rounded border border-white ${selected===s.segment_id?"bg-blue-700":"bg-blue-400"}`} style={{left:`${Math.min(100,s.start/duration*100)}%`,width:`${Math.max(0,Math.min(s.end,duration)-s.start)/duration*100}%`}} />)}</div><p className="mt-2 text-xs text-slate-500">Blue: generated captions · Gray: no caption generated, not proof of no speech or signing.</p>
      {sourceMode&&gaps.length>0&&<details className="mt-4 text-sm"><summary className="cursor-pointer text-slate-600">Uncaptioned intervals ({gaps.length})</summary><div className="mt-2 flex flex-wrap gap-2">{gaps.map(g=><button key={g.start} className={button} onClick={()=>{video.current?.pause();setBounded(false);seek(g.start)}}>{stamp(g.start)}–{stamp(g.end)}</button>)}</div></details>}
    </div>
    <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b p-4"><h2 className="font-semibold text-slate-900">Review captions <span className="ml-2 text-sm font-normal text-slate-500">{rows.length} segments</span></h2><p className="mt-1 text-xs text-slate-500">Select a timestamp to review. Editing pauses playback.</p></div><div className="max-h-[650px] space-y-1 overflow-y-auto p-3">{rows.map((s,i)=><article key={s.segment_id} data-segment-id={s.segment_id} className={`rounded-xl border p-3 ${selected===s.segment_id?"border-blue-400 bg-blue-50":sourceMode&&active?.segment_id===s.segment_id?"border-blue-200 bg-sky-50":"border-transparent"}`}><div className="mb-2 flex items-center justify-between"><button className="rounded px-1 font-mono text-xs text-blue-700 focus-visible:outline-blue-600 disabled:text-slate-400" disabled={!sourceMode} onClick={()=>pick(s)} aria-label={`Review segment ${i+1}`}>{String(i+1).padStart(2,"0")} · {stamp(s.start)} → {stamp(s.end)}</button>{p.modifiedIds.includes(s.segment_id)&&<span className="text-xs text-amber-700">Edited</span>}</div><p className="mb-2 whitespace-pre-wrap break-words text-sm text-slate-500">{s.original}</p><textarea aria-label={`Translation segment ${i+1}`} value={s.translated||""} rows={2} onFocus={()=>{video.current?.pause();setBounded(false);setSelected(s.segment_id)}} onChange={e=>p.onEdit(s.segment_id,e.target.value)} className="w-full resize-y rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none" /></article>)}{!rows.length&&<p className="p-4 text-sm text-slate-500">No caption segments available.</p>}</div><div className="mt-auto border-t bg-slate-50 p-4"><div className="flex flex-wrap gap-2"><button className={button} onClick={p.onSave}>Save draft on this device</button><button className={button+" border-blue-600 text-blue-700"} onClick={p.onRegenerate}>Regenerate</button></div><p role="status" className="mt-2 text-xs text-slate-600">{p.status||"Saving a draft does not regenerate the video."}</p></div></div>
  </section>;
}
