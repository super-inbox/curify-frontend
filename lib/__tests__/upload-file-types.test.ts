import { describe, expect, it } from 'vitest';
import { acceptsUploadFile, UPLOAD_KIND_SPEC } from '../upload-file-types';

describe('shared video upload validation', () => {
  it.each(['video/quicktime', 'video/x-quicktime', 'video/mov', 'application/quicktime', '', 'application/octet-stream', 'binary/octet-stream'])('accepts camera MOV with MIME %s in video and media tools', type => {
    for (const kind of ['video', 'media'] as const) expect(acceptsUploadFile({ name: 'camera.MOV', type }, kind)).toBe(true);
  });
  it('handles MIME parameters and mixed case', () => {
    expect(acceptsUploadFile({ name: 'camera.mov', type: 'Video/QuickTime; codecs=hvc1' }, 'video')).toBe(true);
  });
  it.each(['mp4', 'mov', 'webm', 'avi', 'wmv'])('allows generic MIME only for advertised video extension %s', ext => {
    expect(acceptsUploadFile({ name: `clip.${ext}`, type: '' }, 'video')).toBe(true);
    expect(UPLOAD_KIND_SPEC.video.extList).toContain(`.${ext}`);
  });
  it('rejects unsupported names, conflicting MIME types, and video in audio/image tools', () => {
    for (const name of ['clip.exe', 'clip.mov.exe', 'mov', 'clip']) expect(acceptsUploadFile({ name, type: '' }, 'video')).toBe(false);
    expect(acceptsUploadFile({ name: 'clip.mov', type: 'image/png' }, 'video')).toBe(false);
    for (const kind of ['audio', 'image'] as const) expect(acceptsUploadFile({ name: 'clip.mov', type: 'video/quicktime' }, kind)).toBe(false);
  });
  it('preserves image and audio validation', () => {
    expect(acceptsUploadFile({ name: 'photo.png', type: 'image/png' }, 'image')).toBe(true);
    expect(acceptsUploadFile({ name: 'voice.mp3', type: '' }, 'audio')).toBe(true);
    expect(acceptsUploadFile({ name: 'photo.png', type: '' }, 'image')).toBe(false);
    expect(acceptsUploadFile({ name: 'voice.mp3', type: 'audio/mpeg' }, 'video')).toBe(false);
  });
});
