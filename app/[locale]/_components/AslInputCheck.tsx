"use client";
import { useEffect, useState } from "react";
import { inspectLocal, type InputSignals } from "@/lib/asl-input";
import { VIDEO_TASKS, type VideoTask } from "@/lib/material-video";

export default function AslInputCheck({file, zh, choose, disabled, canSwitch}: {
  file: File | null; zh: boolean; choose: (task: VideoTask) => void;
  disabled: boolean; canSwitch: boolean;
}) {
  const [result, setResult] = useState<{file: File; signals: InputSignals}>();
  useEffect(() => {
    if (!file?.size) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    inspectLocal(file, controller.signal).then(signals => {
      if (!controller.signal.aborted) setResult({file, signals});
    }).catch(() => {}).finally(() => clearTimeout(timer));
    return () => { controller.abort(); clearTimeout(timer); };
  }, [file]);
  const s = result && result.file === file ? result.signals : {};
  const warning = s.faceMissing || s.distant || s.dark || s.small || s.still;
  return <aside aria-live="polite" className="w-full rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
    <strong>{s.audible
      ? (zh ? '检测到声音。你需要翻译手语，还是处理说话声？' : 'Sound detected. Do you want the signing or the speech?')
      : (zh ? '要翻译画面中的美式手语吗？' : 'Translating American Sign Language?')}</strong>
    <p className="mt-1">{zh ? 'ASL 读取手语动作。请确认画面中有连续可见的脸和双手，普通手势或动画可能无法翻译。' : 'ASL reads signing. Check that the face and hands stay visible. Gestures or animation alone may not translate.'}</p>
    {warning && <p className="mt-2 font-medium">
      {s.dark ? (zh?'抽样画面偏暗。':'Sampled frames look dark. ') :
       s.still ? (zh?'抽样画面变化很少。':'Little movement in sampled frames. ') :
       s.distant ? (zh?"人物在画面中较小。":"The person appears small in the frame. ") : s.small ? (zh?'分辨率较低。':'Low resolution. ') :
       (zh?'抽样未检测到脸。':'No face detected in sampled frames. ')}
      {zh?'请预览视频，必要时转正或更换清晰近景。':'Check orientation and use a clearer close-up if needed.'}
    </p>}
    {canSwitch && <div className="mt-2 flex flex-wrap gap-3">
      {VIDEO_TASKS.filter(t=>t.id!=='asl').map(t=>
        <button type="button" key={t.id} disabled={disabled} onClick={()=>choose(t)}
          className="text-blue-700 underline">{zh?t.zh:t.en}</button>)}
    </div>}
  </aside>;
}
