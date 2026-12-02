// Per-kind whitelists used by the file-picker accept= filter, drag/drop
// MIME validation, the visible filetype hint, and the error message. The
// kind comes from the parent (driven by lib/create-job-ui.ts:acceptedKinds),
// defaults to "video" so existing call sites keep their current behavior.
// "media" = video OR audio (audio-only tools that extract the audio track).
export type UploadKind = "video" | "audio" | "image" | "media";

const VIDEO_MIME = [
  "video/mp4",
  "video/quicktime",
  "video/x-quicktime",
  "video/mov",
  "application/quicktime",
  "video/webm",
  "video/x-msvideo",
  "video/x-ms-wmv",
];
const AUDIO_MIME = [
  "audio/mpeg", // .mp3
  "audio/wav",
  "audio/x-wav",
  "audio/mp4", // .m4a (sometimes reported as audio/mp4)
  "audio/x-m4a",
  "audio/m4a",
  "audio/aac",
  "audio/ogg",
  "audio/flac",
  "audio/webm",
];

export const UPLOAD_KIND_SPEC: Record<
  UploadKind,
  { mimeTypes: string[]; extList: string; extLabel: string }
> = {
  video: {
    mimeTypes: VIDEO_MIME,
    extList: ".mp4,.mov,.webm,.avi,.wmv",
    extLabel: ".mp4/.mov/.webm/.avi/.wmv",
  },
  audio: {
    mimeTypes: AUDIO_MIME,
    extList: ".mp3,.wav,.m4a,.aac,.flac,.ogg,.webm",
    extLabel: ".mp3/.wav/.m4a/.aac/.flac/.ogg",
  },
  media: {
    mimeTypes: [...VIDEO_MIME, ...AUDIO_MIME],
    extList: ".mp4,.mov,.webm,.avi,.wmv,.mp3,.wav,.m4a,.aac,.flac,.ogg",
    extLabel: "video or audio (.mp4/.mov/.mp3/.wav/.m4a/…)",
  },
  image: {
    mimeTypes: [
      "image/jpeg",        // .jpg/.jpeg
      "image/png",
      "image/webp",
    ],
    extList: ".jpg,.jpeg,.png,.webp",
    extLabel: ".jpg/.png/.webp",
  },
};

// Browsers do not reliably report a MIME type for camera/container files.
// Only fall back to extensions when the reported type is absent or generic;
// a conflicting concrete type (e.g. image/png for clip.mov) stays rejected.
export function acceptsUploadFile(file: { name: string; type: string }, kind: UploadKind): boolean {
  const mime = file.type.split(";", 1)[0].trim().toLowerCase();
  const spec = UPLOAD_KIND_SPEC[kind];
  if (spec.mimeTypes.includes(mime)) return true;
  if (kind === "image" || !["", "application/octet-stream", "binary/octet-stream", "application/x-octet-stream"].includes(mime)) return false;
  const dot = file.name.lastIndexOf(".");
  return dot >= 0 && spec.extList.split(",").includes(file.name.slice(dot).toLowerCase());
}
