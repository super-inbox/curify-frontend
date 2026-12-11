/** Shared browser recording primitives. No uploads, auth or task creation. */
export function pickRecordingMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/webm;codecs=vp9,opus'].find(type => {
    try { return MediaRecorder.isTypeSupported(type); } catch { return false; }
  });
}
export function recordingExtension(mime?: string): string {
  return mime?.startsWith('video/mp4') ? 'mp4' : 'webm';
}
export function createVideoRecorder(stream: MediaStream, videoBitsPerSecond?: number): MediaRecorder {
  const mimeType = pickRecordingMimeType();
  return new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), ...(videoBitsPerSecond ? { videoBitsPerSecond } : {}) });
}
export function stopMediaStream(stream?: MediaStream | null) {
  stream?.getTracks().forEach(track => track.stop());
}
