'use client';
import { createPortal } from 'react-dom';
import {videoUploadErrorCode, type VideoUploadErrorCode} from '@/services/video';
import { useEffect, useRef, useState } from 'react';
import { useCameraRecording, type CameraEvent, type CameraTake } from '@/lib/media/use-camera-recording';

export default function CameraVideoInput({ onConfirm, onCancel, onEvent, zh = false, audio = false, maxSeconds = 120 }: {
  onConfirm: (take: CameraTake) => Promise<void>; onCancel: () => void;
  onEvent?: (event: CameraEvent | 'upload-start' | 'upload-success' | 'upload-error' | `upload-error:${VideoUploadErrorCode}` | 'format:mp4' | 'format:webm') => void;
  zh?: boolean; audio?: boolean; maxSeconds?: number;
}) {
  const camera = useCameraRecording({ maxSeconds, audio, onEvent });
  const preview = useRef<HTMLVideoElement>(null);
  const pending = useRef(false);
  const mounted = useRef(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<VideoUploadErrorCode | null>(null);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const media = window.matchMedia?.('(max-width: 639px)');
    if (!media) return;
    const update = () => setMobile(media.matches); update();
    media.addEventListener('change', update); return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (!mobile) return;
    const previous = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [mobile]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (preview.current) preview.current.srcObject = camera.stream; }, [camera.stream, camera.phase, mobile]);
  const t = (en: string, cn: string) => zh ? cn : en;
  const confirm = async () => {
    if (!camera.take || pending.current) return;
    pending.current = true; setUploading(true); setUploadError(null); onEvent?.(camera.take.file.type.startsWith('video/mp4') ? 'format:mp4' : 'format:webm'); onEvent?.('upload-start');
    try { await onConfirm(camera.take); if (mounted.current) onEvent?.('upload-success'); }
    catch (error) { if (mounted.current) { const code=videoUploadErrorCode(error); setUploadError(code); onEvent?.('upload-error'); onEvent?.(`upload-error:${code}`); } }
    finally { pending.current = false; if (mounted.current) setUploading(false); }
  };
  const button = 'cursor-pointer rounded-lg border border-blue-200 bg-white px-4 py-3 text-sm text-blue-700 disabled:opacity-50';
  const content = <section aria-label={t('Camera recording', '摄像头录制')} role={mobile?'dialog':undefined} aria-modal={mobile?true:undefined} className={mobile?'fixed inset-0 z-[120] flex h-dvh w-full flex-col gap-3 overflow-y-auto bg-white px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]':'w-full max-w-md space-y-3'}>
    {mobile && <h3 className="text-lg font-semibold text-purple-700">{t('Record video', '录制视频')}</h3>}
    <p className="text-sm">{audio ? t(`Record up to ${camera.maxSeconds} seconds with microphone audio.`, `最长 ${camera.maxSeconds} 秒，同时录制麦克风声音。`) : t(`Record up to ${camera.maxSeconds} seconds. Keep both hands, your face and upper body in frame.`, `最长 ${camera.maxSeconds} 秒。请让双手、面部和上半身始终在画面内。`)}</p>
    <p className="text-xs text-gray-500">{t('Nothing is uploaded until you confirm. Translation is a separate paid step.', '确认后才上传。翻译需另行确认并按原价格收费。')}</p>
    <div className={mobile?"flex min-h-[140px] flex-1 items-center justify-center overflow-hidden rounded-xl bg-black":"space-y-3"}>
    {camera.stream && <video ref={preview} autoPlay playsInline muted aria-label={t('Live camera preview', '实时取景')} className={mobile?"h-full w-full object-contain":"aspect-video w-full rounded-lg bg-black object-contain"} />}
    {camera.take && <video controls playsInline src={camera.take.url} aria-label={t('Review recording', '预览录制')} className={mobile?"h-full w-full object-contain":"aspect-video w-full rounded-lg bg-black object-contain"} />}
    {mobile && !camera.stream && !camera.take && <p className="p-4 text-center text-sm text-white">{t('Enable your camera to frame your video.', '开启摄像头，调整取景。')}</p>}
    </div>
    {camera.phase === 'requesting' && <p role="status">{t('Waiting for camera permission. You can cancel and upload a file instead.', '等待摄像头权限。也可取消并上传文件。')}</p>}
    {camera.phase === 'recording' && <p role="timer">{Math.floor(camera.elapsed)} / {camera.maxSeconds}s</p>}
    {!!camera.error && <p role="alert">{camera.error === 'camera' ? t('Camera unavailable or permission denied. Retry or upload a file.', '无法使用摄像头或权限被拒绝，请重试或上传文件。') : t('Recording could not be used, was too long or too large. Please record again.', '录制无法使用、超时或过大，请重新录制。')}</p>}
    {uploadError && <p role="alert" className="text-sm text-red-600">{uploadError==='auth'?t('Sign in again to upload. Save this recording before leaving.', '登录已失效，请先保存录制，再重新登录上传。'):uploadError==='too-large'?t('The recording is too large. Save it, then record a shorter clip.', '录制文件过大。请先保存，再录制更短的视频。'):uploadError==='format'?t('The server could not read this recording. Save it and try exporting as MP4.', '服务器无法读取录制。请先保存，再尝试导出为 MP4。'):t('Upload failed. Your recording is still here; retry or save it before leaving.', '上传失败。录制仍保留，可重试或先下载保存。')}</p>}
    <div className="flex flex-wrap gap-2">
      {camera.phase === 'idle' && <button type="button" className={button} onClick={() => void camera.open()}>{t('Enable camera', '开启摄像头')}</button>}
      {camera.phase === 'ready' && <button type="button" className={button} onClick={camera.start}>{t('Start recording', '开始录制')}</button>}
      {camera.phase === 'recording' && <button type="button" className={button} onClick={camera.stop}>{t('Stop recording', '停止录制')}</button>}
      {camera.take && <>
        <button type="button" className={button} disabled={uploading} onClick={confirm}>{uploading ? t('Uploading…', '上传中…') : uploadError ? t('Retry upload', '重试上传') : t('Use this recording', '使用这段录制')}</button>
        <button type="button" className={button} disabled={uploading} onClick={() => { setUploadError(null); camera.reset(); }}>{t('Record again', '重新录制')}</button>
        <a href={camera.take.url} download={camera.take.file.name} className={button}>{t('Save recording', '保存录制')}</a>
      </>}
      <button type="button" className={button} disabled={uploading} onClick={() => { camera.reset(); onCancel(); }}>{t('Back to file / YouTube', '返回文件 / YouTube')}</button>
    </div>
  </section>;
  return mobile ? createPortal(content, document.body) : content;
}
