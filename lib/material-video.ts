export const VIDEO_TASKS = [
  {id:'asl',slug:'asl-video-translator',job:'asl_translation',en:'Translate ASL signing',zh:'翻译 ASL 手语'},
  {id:'subtitles',slug:'bilingual-subtitles',job:'subtitle_only',en:'Add speech subtitles',zh:'添加语音字幕'},
  {id:'dubbing',slug:'video-dubbing',job:'full_translation',en:'Translate / dub speech',zh:'翻译／配音'},
] as const;
export type VideoTask = typeof VIDEO_TASKS[number];
export function suggestVideoTask(prompt:string):VideoTask['id']|null {
  if (/\b(asl|sign language)\b|手语/i.test(prompt)) return 'asl';
  if (/dub|voiceover|配音/i.test(prompt)) return 'dubbing';
  if (/subtitl|caption|字幕/i.test(prompt)) return 'subtitles';
  if (/translat|翻译/i.test(prompt)) return 'dubbing';
  return null;
}
export type VideoMaterial = {owner:string | number;videoId:string;url:string;seconds:number;task:VideoTask['id'];createdAt:number};
export const MATERIAL_KEY='curify-video-material-v1';
export function readVideoMaterial(raw:string|null,owner:string | number,now=Date.now()):VideoMaterial|null {
  try {const d=JSON.parse(raw||'null');
    if(!d || d.owner!==owner || !VIDEO_TASKS.some(t=>t.id===d.task) || typeof d.videoId!=='string' || !d.videoId || typeof d.url!=='string' || !d.url.startsWith('https://') || !Number.isFinite(d.seconds) || d.seconds<=0 || !Number.isFinite(d.createdAt) || now-d.createdAt>3600000 || d.createdAt>now) return null;
    return d;
  } catch{return null;}
}
