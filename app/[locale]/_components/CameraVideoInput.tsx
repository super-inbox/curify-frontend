'use client';
import { useEffect, useRef, useState } from 'react';
import { useCameraRecording, type CameraEvent, type CameraTake } from '@/lib/media/use-camera-recording';

export default function CameraVideoInput({ onConfirm, onCancel, onEvent, zh = false, audio = false, maxSeconds = 120 }: {
  onConfirm: (take: CameraTake) => Promise<void>; onCancel: () => void;
  onEvent?: (event: CameraEvent | 'upload-start' | 'upload-success' | 'upload-error') => void;
  zh?: boolean; audio?: boolean; maxSeconds?: number;
}) {
  const camera = useCameraRecording({ maxSeconds, audio, onEvent });
  const preview = useRef<HTMLVideoElement>(null);
  const pending = useRef(false);
  const mounted = useRef(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (preview.current) preview.current.srcObject = camera.stream; }, [camera.stream, camera.phase]);
  const t = (en: string, cn: string) => zh ? cn : en;
  const confirm = async () => {
    if (!camera.take || pending.current) return;
    pending.current = true; setUploading(true); setUploadError(false); onEvent?.('upload-start');
    try { await onConfirm(camera.take); if (mounted.current) onEvent?.('upload-success'); }
    catch { if (mounted.current) { setUploadError(true); onEvent?.('upload-error'); } }
    finally { pending.current = false; if (mounted.current) setUploading(false); }
  };
  const button = 'rounded-lg border px-4 py-2 text-sm disabled:opacity-50';
  return <section aria-label={t('Camera recording', '摄像头录制')} className="w-full max-w-md space-y-3">
    <p className="text-sm">{audio ? t(`Record up to ${camera.maxSeconds} seconds with microphone audio.`, `最长 ${camera.maxSeconds} 秒，同时录制麦克风声音。`) : t(`Record up to ${camera.maxSeconds} seconds. Keep both hands, your face and upper body in frame.`, `最长 ${camera.maxSeconds} 秒。请让双手、面部和上半身始终在画面内。`)}</p>
    <p className="text-xs text-gray-500">{t('Nothing is uploaded until you confirm. Translation is a separate paid step.', '确认后才上传。翻译需另行确认并按原价格收费。')}</p>
    {camera.stream && <video ref={preview} autoPlay playsInline muted aria-label={t('Live camera preview', '实时取景')} className="aspect-video w-full rounded-lg bg-black object-contain" />}
    {camera.take && <video controls playsInline src={camera.take.url} aria-label={t('Review recording', '预览录制')} className="aspect-video w-full rounded-lg bg-black" />}
    {camera.phase === 'requesting' && <p role="status">{t('Waiting for camera permission. You can cancel and upload a file instead.', '等待摄像头权限。也可取消并上传文件。')}</p>}
    {camera.phase === 'recording' && <p role="timer">{Math.floor(camera.elapsed)} / {camera.maxSeconds}s</p>}
    {!!camera.error && <p role="alert">{camera.error === 'camera' ? t('Camera unavailable or permission denied. Retry or upload a file.', '无法使用摄像头或权限被拒绝，请重试或上传文件。') : t('Recording could not be used, was too long or too large. Please record again.', '录制无法使用、超时或过大，请重新录制。')}</p>}
    {uploadError && <p role="alert">{t('Upload failed. Your recording is still here; retry or save it before leaving.', '上传失败。录制仍保留，可重试或先下载保存。')}</p>}
    <div className="flex flex-wrap gap-2">
      {camera.phase === 'idle' && <button type="button" className={button} onClick={() => void camera.open()}>{t('Enable camera', '开启摄像头')}</button>}
      {camera.phase === 'ready' && <button type="button" className={button} onClick={camera.start}>{t('Start recording', '开始录制')}</button>}
      {camera.phase === 'recording' && <button type="button" className={button} onClick={camera.stop}>{t('Stop recording', '停止录制')}</button>}
      {camera.take && <>
        <button type="button" className={button} disabled={uploading} onClick={confirm}>{uploading ? t('Uploading…', '上传中…') : t('Use this recording', '使用这段录制')}</button>
        <button type="button" className={button} disabled={uploading} onClick={() => { setUploadError(false); camera.reset(); }}>{t('Record again', '重新录制')}</button>
        <a href={camera.take.url} download={camera.take.file.name} className={button}>{t('Save recording', '保存录制')}</a>
      </>}
      <button type="button" className={button} disabled={uploading} onClick={() => { camera.reset(); onCancel(); }}>{t('Back to file / YouTube', '返回文件 / YouTube')}</button>
    </div>
  </section>;
}
