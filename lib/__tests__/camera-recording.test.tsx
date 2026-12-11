import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCameraRecording } from '../media/use-camera-recording';
import { createVideoRecorder, recordingExtension } from '../media/video-recording';

class Recorder {
  static instances: Recorder[] = [];
  static isTypeSupported = vi.fn((type: string) => type === 'video/webm');
  state = 'inactive'; mimeType = 'video/webm';
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public stream: MediaStream, public options?: MediaRecorderOptions) { Recorder.instances.push(this); }
  start() { this.state = 'recording'; }
  stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['video'], { type: this.mimeType }) }); this.onstop?.(); }
}
const trackStop = vi.fn();
const stream = { getTracks: () => [{ stop: trackStop }], getVideoTracks: () => [{}] } as unknown as MediaStream;
let getMedia: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.useFakeTimers(); Recorder.instances = []; trackStop.mockClear();
  vi.stubGlobal('MediaRecorder', Recorder);
  getMedia = vi.fn().mockResolvedValue(stream);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: getMedia } });
  URL.createObjectURL = vi.fn(() => 'blob:take'); URL.revokeObjectURL = vi.fn();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
async function ready(result: { current: ReturnType<typeof useCameraRecording> }) { await act(async () => { await result.current.open(); }); }
describe('shared camera lifecycle', () => {
  it('requests video only, previews first, stops automatically at 120 seconds and produces a real matching file', async () => {
    const { result } = renderHook(() => useCameraRecording()); await ready(result);
    expect(getMedia.mock.calls[0][0].audio).toBe(false); expect(result.current.phase).toBe('ready'); expect(Recorder.instances).toHaveLength(0);
    act(() => result.current.start()); act(() => vi.advanceTimersByTime(120000));
    expect(result.current.phase).toBe('review'); expect(result.current.take?.durationSeconds).toBe(119.5);
    expect(result.current.take?.file.name).toBe('camera-recording.webm'); expect(result.current.take?.file.size).toBeGreaterThan(0); expect(trackStop).toHaveBeenCalled();
  });
  it('ignores and stops a late permission grant after cancellation', async () => {
    let resolve!: (s: MediaStream) => void; getMedia.mockReturnValue(new Promise(r => { resolve = r; }));
    const { result } = renderHook(() => useCameraRecording());
    act(() => { void result.current.open(); }); expect(result.current.phase).toBe('requesting');
    act(() => result.current.reset()); await act(async () => { resolve(stream); });
    expect(result.current.phase).toBe('idle'); expect(trackStop).toHaveBeenCalled(); expect(result.current.stream).toBeNull();
  });
  it('surfaces denied permissions and permits retry', async () => {
    getMedia.mockRejectedValueOnce(new DOMException('denied', 'NotAllowedError'));
    const { result } = renderHook(() => useCameraRecording()); await ready(result);
    expect(result.current.error).toBe('camera'); await ready(result); expect(result.current.phase).toBe('ready');
  });
  it('cleans up a live recorder and pending timers on unmount', async () => {
    const { result, unmount } = renderHook(() => useCameraRecording()); await ready(result); act(() => result.current.start());
    unmount(); expect(trackStop).toHaveBeenCalled(); expect(Recorder.instances[0].state).toBe('inactive'); expect(vi.getTimerCount()).toBe(0);
  });
  it('releases the old result URL on retake and prevents double start', async () => {
    const { result } = renderHook(() => useCameraRecording()); await ready(result); act(() => { result.current.start(); result.current.start(); });
    expect(Recorder.instances).toHaveLength(1); act(() => vi.advanceTimersByTime(2000)); act(() => result.current.stop());
    act(() => result.current.reset()); expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:take'); expect(result.current.take).toBeNull();
  });
  it('uses a Safari-compatible MP4 MIME when supported', () => {
    Recorder.isTypeSupported.mockImplementation(type => type === 'video/mp4');
    const rec = createVideoRecorder(stream); expect(Recorder.instances.at(-1)?.options?.mimeType).toBe('video/mp4');
    expect(recordingExtension('video/mp4;codecs=avc1')).toBe('mp4'); expect(rec).toBeTruthy();
    Recorder.isTypeSupported.mockImplementation(type => type === 'video/webm');
  });
});

it('prefers MP4 over WebM when both are supported without renaming the bytes', () => {
 Recorder.isTypeSupported.mockImplementation(() => true); createVideoRecorder(stream);
 expect(Recorder.instances.at(-1)?.options?.mimeType).toBe('video/mp4;codecs=avc1.42E01E');
 Recorder.isTypeSupported.mockImplementation(type => type === 'video/webm');
});
