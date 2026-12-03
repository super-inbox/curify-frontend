'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createVideoRecorder, recordingExtension, stopMediaStream } from './video-recording';

export type CameraPhase = 'idle' | 'requesting' | 'ready' | 'recording' | 'review';
export type CameraTake = { file: File; durationSeconds: number; url: string };
export type CameraEvent = 'request' | 'ready' | 'start' | 'complete' | 'cancel' | 'error';

/** Acquisition/recording only. The caller explicitly confirms and uploads a take. */
export function useCameraRecording({ maxSeconds = 120, audio = false, onEvent }: {
  maxSeconds?: number; audio?: boolean; onEvent?: (event: CameraEvent) => void;
} = {}) {
  const [phase, setPhase] = useState<CameraPhase>('idle');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [take, setTake] = useState<CameraTake | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');
  const live = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stoppedAt = useRef<number | null>(null);
  const objectUrl = useRef('');
  const generation = useRef(0);
  const requesting = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clock = useRef<ReturnType<typeof setInterval> | null>(null);
  const event = useRef(onEvent); event.current = onEvent;
  const limit = Math.max(1, Math.min(120, maxSeconds));
  const clearTimers = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    if (clock.current) clearInterval(clock.current);
    timer.current = null; clock.current = null;
  }, []);
  const dispose = useCallback(() => {
    generation.current++; requesting.current = false; clearTimers();
    const rec = recorder.current; recorder.current = null;
    if (rec) { rec.onstop = null; rec.ondataavailable = null; rec.onerror = null; if (rec.state !== 'inactive') rec.stop(); }
    stopMediaStream(live.current); live.current = null;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = '';
  }, [clearTimers]);
  useEffect(() => dispose, [dispose]);
  const reset = useCallback(() => {
    dispose(); setStream(null); setTake(null); setElapsed(0); setError(''); setPhase('idle');
    event.current?.('cancel');
  }, [dispose]);
  const open = useCallback(async () => {
    if (requesting.current) return;
    dispose(); const token = generation.current; requesting.current = true;
    setTake(null); setStream(null); setError(''); setElapsed(0); setPhase('requesting'); event.current?.('request');
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('unsupported');
      const next = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 }, facingMode: 'user' }, audio });
      if (token !== generation.current) { stopMediaStream(next); return; }
      if (!next.getVideoTracks().length) { stopMediaStream(next); throw new Error('missing video'); }
      requesting.current = false; live.current = next; setStream(next); setPhase('ready'); event.current?.('ready');
    } catch {
      if (token !== generation.current) return;
      requesting.current = false; setPhase('idle'); setError('camera'); event.current?.('error');
    }
  }, [audio, dispose]);
  const stop = useCallback(() => {
    const rec = recorder.current;
    if (rec && rec.state !== 'inactive') { stoppedAt.current = performance.now(); rec.stop(); }
    clearTimers();
  }, [clearTimers]);
  const start = useCallback(() => {
    if (!live.current || recorder.current) return;
    const token = generation.current;
    const started = performance.now(); stoppedAt.current = null;
    const chunks: Blob[] = []; let bytes = 0; let failure = '';
    try {
      const rec = createVideoRecorder(live.current, 2_000_000); recorder.current = rec;
      rec.ondataavailable = e => {
        if (token !== generation.current || !e.data.size) return;
        chunks.push(e.data); bytes += e.data.size;
        if (bytes > 80 * 1024 * 1024) { failure = 'size'; stop(); }
      };
      rec.onerror = () => { failure = 'recording'; stop(); };
      rec.onstop = () => {
        if (token !== generation.current) return;
        clearTimers(); recorder.current = null;
        stopMediaStream(live.current); live.current = null; setStream(null);
        const seconds = ((stoppedAt.current ?? performance.now()) - started) / 1000;
        const blob = new Blob(chunks, { type: rec.mimeType || chunks[0]?.type || 'video/webm' });
        // A suspended background tab may deliver its timer late. Reject that
        // take instead of silently uploading a recording longer than the limit.
        if (failure || !blob.size || seconds > limit) {
          setError(failure || (seconds > limit ? 'duration' : 'empty')); setPhase('idle'); event.current?.('error'); return;
        }
        objectUrl.current = URL.createObjectURL(blob);
        setTake({ file: new File([blob], `camera-recording.${recordingExtension(blob.type)}`, { type: blob.type }), durationSeconds: Math.min(seconds, limit), url: objectUrl.current });
        setElapsed(Math.min(seconds, limit)); setPhase('review'); event.current?.('complete');
      };
      rec.start(1000); setError(''); setElapsed(0); setPhase('recording'); event.current?.('start');
      // Leave a small scheduling margin so a two-minute clip does not become
      // a three-minute billing bucket through a delayed stop callback.
      timer.current = setTimeout(stop, Math.max(0.5, limit - 0.5) * 1000);
      clock.current = setInterval(() => setElapsed(Math.min(limit, (performance.now() - started) / 1000)), 250);
    } catch {
      dispose(); setStream(null); setPhase('idle'); setError('recording'); event.current?.('error');
    }
  }, [clearTimers, dispose, limit, stop]);
  return { phase, stream, take, elapsed, error, open, start, stop, reset, maxSeconds: limit };
}
