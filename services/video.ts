// services/video.ts
import { apiClient } from './api';

export interface VideoUploadResponse {
  stored_filename: string;
  blob_url: string;
  video_id: string;
  thumbnail_signed_url?: string;
}

export type VideoUploadErrorCode = 'auth' | 'too-large' | 'format' | 'server' | 'network' | 'invalid-response';
export class VideoUploadError extends Error {
  constructor(public code: VideoUploadErrorCode) { super(code); this.name = 'VideoUploadError'; }
}
export function videoUploadErrorCode(error: unknown): VideoUploadErrorCode {
  if (error instanceof VideoUploadError) return error.code;
  const message = error instanceof Error ? error.message : '';
  if (/API Error 40[13]:/.test(message)) return 'auth';
  if (/API Error 413:/.test(message)) return 'too-large';
  if (/API Error (400|415|422):/.test(message)) return 'format';
  if (/API Error 5\d\d:/.test(message)) return 'server';
  return 'network';
}
// The API can return HTTP 200 with a failure status_code and null data.
// Validate the envelope here so recording UI preserves an actionable category.
export function readVideoUploadResponse(res: {status_code?: number; data?: VideoUploadResponse | null}): VideoUploadResponse {
  if (res.status_code && res.status_code >= 400) {
    throw new VideoUploadError(videoUploadErrorCode(new Error(`API Error ${res.status_code}:`)));
  }
  if (!res.data?.video_id || !res.data.blob_url) throw new VideoUploadError('invalid-response');
  return res.data;
}
export const videoService = {
  // opts.isAudio marks the file as an audio-only upload (extracted audio track
  // or a raw audio file) for the audio-only tools — the backend then skips mp4
  // validation and stages the audio directly. See lib/extract_audio.ts.
  async uploadVideo(file: File, opts?: { isAudio?: boolean }): Promise<VideoUploadResponse> {
    const formData = new FormData();
    formData.append("is_youtube_upload", "false");
    if (opts?.isAudio) formData.append("is_audio_upload", "true");
    formData.append("video_file", file);

    const res = await apiClient.request<{ status_code?: number; data?: VideoUploadResponse | null }>('/videos/upload', {
      method: 'POST',
      body: formData,
    });

    return readVideoUploadResponse(res);
  },

  async uploadYoutubeVideo(youtubeUrl: string): Promise<VideoUploadResponse> {
    const formData = new FormData();
    formData.append("is_youtube_upload", "true");
    formData.append("youtube_url", youtubeUrl);

    const res = await apiClient.request<{ status_code?: number; data?: VideoUploadResponse | null }>('/videos/upload', {
      method: 'POST',
      body: formData,
    });

    return readVideoUploadResponse(res);
  },

  // Lightweight metadata-only probe (no download) so the UI can show the
  // upfront "Credits Required" prompt + gate on credits BEFORE downloading the
  // whole video — parity with the uploaded-file flow.
  async getYoutubeMetadata(youtubeUrl: string): Promise<YoutubeMetadata> {
    const formData = new FormData();
    formData.append("youtube_url", youtubeUrl);

    const res = await apiClient.request<{ data: YoutubeMetadata }>('/videos/youtube-metadata', {
      method: 'POST',
      body: formData,
    });

    return res.data;
  }
};

export interface YoutubeMetadata {
  duration_seconds: number;
  title?: string;
  thumbnail?: string;
}

