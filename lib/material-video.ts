export const VIDEO_TASKS = [
  {id:'asl',slug:'asl-video-translator',job:'asl_translation',en:'Translate ASL',zh:'翻译 ASL',descriptionEn:'Read signing in the video',descriptionZh:'识别画面中的手语'},
  {id:'subtitles',slug:'bilingual-subtitles',job:'subtitle_only',en:'Add subtitles',zh:'添加字幕',descriptionEn:'Turn speech into captions',descriptionZh:'把说话转成字幕'},
  {id:'dubbing',slug:'video-dubbing',job:'full_translation',en:'Translate & dub',zh:'翻译与配音',descriptionEn:'Translate speech, with optional voiceover',descriptionZh:'翻译说话，可添加配音'},
] as const;
export type VideoTask = typeof VIDEO_TASKS[number];
export type VideoMaterial = {entry?:'material';hasAudio?:boolean;owner:string | number;videoId:string;url:string;seconds:number;task:VideoTask['id']|null;createdAt:number};
export const MATERIAL_KEY='curify-video-material-v1';
export function readVideoMaterial(raw:string|null,owner:string | number,now=Date.now()):VideoMaterial|null {
  try {const d=JSON.parse(raw||'null');
    if(!d || (d.hasAudio!==undefined&&typeof d.hasAudio!=='boolean') || d.owner!==owner || !(d.task===null||VIDEO_TASKS.some(t=>t.id===d.task)) || typeof d.videoId!=='string' || !d.videoId || typeof d.url!=='string' || !isVideoStorageReference(d.url) || !Number.isFinite(d.seconds) || d.seconds<=0 || !Number.isFinite(d.createdAt) || now-d.createdAt>3600000 || d.createdAt>now) return null;
    return d;
  } catch{return null;}
}

// Upload returns a private blob key, not a public playback URL.
export function isVideoStorageReference(value:string):boolean {
 return /^https:\/\//.test(value) || (/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_./-]+$/.test(value) && !value.split('/').includes('..'));
}
export function videoPlaybackUrl(value:string):string|null {
 return value.startsWith('https://') ? value : null;
}
