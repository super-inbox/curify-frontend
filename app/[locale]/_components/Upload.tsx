"use client";

import { useRef, useState } from "react";
import Icon from "./Icon";
import { videoService } from "@/services/video";
import { imageService } from "@/services/image";
import { extractAudioWav } from "@/lib/extract_audio";

import { acceptsUploadFile, UPLOAD_KIND_SPEC, type UploadKind } from "@/lib/upload-file-types";

interface Props {
  /** Let a material-first flow preview/confirm before uploading. */
  onFileSelected?: (file: File) => void;
  onUploaded: (
    videoId: string,
    blobUrl: string,
    thumbnailUrl?: string
  ) => void;
  onPreviewReady?: (localPreviewUrl: string, file: File) => void;
  onUploadStart?: () => void;
  onUploadError?: (error: string, isAuthError?: boolean) => void;
  /** What kind of file this Upload accepts. Defaults to "video". */
  acceptedKinds?: UploadKind;
  imageUploadEndpoint?: '/images/upload' | '/creative-video/upload';
  /** Audio-only tools: extract the audio track in the browser and upload just
   *  that (16 kHz mono WAV). A video is decoded to audio; an audio file is sent
   *  as-is; if decoding fails we fall back to uploading the original file. */
  extractAudio?: boolean;
  /** Compact dropzone — smaller box + condensed copy. Used where the upload is
   *  a secondary affordance inside a denser layout (e.g. the gallery reproduce
   *  panel) rather than the primary full-size dropzone. */
  compact?: boolean;
}

export default function Upload({
  onFileSelected,
  onUploaded,
  onPreviewReady,
  onUploadStart,
  onUploadError,
  acceptedKinds = "video",
  imageUploadEndpoint = "/images/upload",
  extractAudio = false,
  compact = false,
}: Props) {
  const { extList: ACCEPT_ATTR, extLabel: TYPE_LABEL } =
    UPLOAD_KIND_SPEC[acceptedKinds];
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const file = fileList[0];
    if (!acceptsUploadFile(file, acceptedKinds)) {
      const errorMsg = `Only ${TYPE_LABEL.split("/").join(", ")} files are supported`;
      alert(errorMsg);
      onUploadError?.(errorMsg);
      return;
    }

    if (onFileSelected) { onFileSelected(file); return; }

    // Show local preview immediately
    const localUrl = URL.createObjectURL(file);
    onPreviewReady?.(localUrl, file);

    // Notify parent that upload is starting
    onUploadStart?.();

    // Upload in the background. Image kind goes through the image upload
    // endpoint (reference image for image-to-image templates) and reports
    // back (image_id, blob_url); video/audio keep the existing path.
    try {
      if (acceptedKinds === "image") {
        const res = await imageService.uploadImage(file, imageUploadEndpoint);
        onUploaded(res.image_id, res.blob_url);
      } else {
        // Audio-only tools: upload just the audio track. A video is decoded to
        // a compact 16 kHz mono WAV; an audio file is uploaded as-is; if the
        // browser can't decode, fall back to uploading the original file.
        let toUpload = file;
        let isAudio = false;
        if (extractAudio) {
          if (file.type.startsWith("audio/")) {
            isAudio = true;
          } else {
            try {
              toUpload = await extractAudioWav(file);
              isAudio = true;
            } catch (e) {
              console.warn("audio extraction failed; uploading original file", e);
            }
          }
        }
        const res = await videoService.uploadVideo(toUpload, { isAudio });
        onUploaded(res.video_id, res.blob_url, res.thumbnail_signed_url);
      }
    } catch (err) {
      console.error("❌ Upload failed:", err);
      // A 401 here means the session token lapsed (access tokens are long-lived
      // but do expire). Retrying can't help — the user must re-authenticate — so
      // surface that distinctly and let the caller route to sign-in instead of a
      // dead-end "try again". apiClient already cleared the stale token and fired
      // `auth:expired`, so an image dropzone will also flip to its sign-in CTA.
      const raw = String((err as { message?: string })?.message || "");
      const isAuthError =
        /\b401\b/.test(raw) || /not authenticated|validate credentials/i.test(raw);
      const errorMsg = isAuthError
        ? "Your session expired — please sign in again."
        : "Upload failed, please try again.";
      // Skip the jarring alert for the auth case; the sign-in CTA/drawer handles it.
      if (!isAuthError) alert(errorMsg);
      onUploadError?.(errorMsg, isAuthError);
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFile(e.dataTransfer.files);
      }}
      className={`
        flex flex-col items-center justify-center
        cursor-pointer rounded-xl text-center transition
        ${compact ? "w-full h-28 p-3" : "w-100 h-60 p-6"}
        ${
          isDragging
            ? "bg-[var(--p-blue)]/6 opacity-80 shadow-[inset_0_0_0_0_var(--c4)]"
            : "bg-white opacity-100 shadow-[inset_0_0_0_1px_var(--c4)]"
        }
      `}
    >
      <Icon name="add" size={compact ? 5 : 8} />
      <p
        className={`text-[var(--c2)] font-bold ${
          compact ? "text-xs mt-2 mb-0.5" : "text-base mt-4.5 mb-1.5"
        }`}
      >
        {compact ? "Click or drop to upload" : "Drag & Drop or Click to Upload"}
      </p>
      {!compact && (
        <div className="flex items-center mb-[-0.625rem]">
          <p>{TYPE_LABEL}</p>
          <button className="p-2.5 mr-[-0.625rem]">
            <Icon name="info" />
          </button>
        </div>
      )}
      {!compact && acceptedKinds !== "image" && (
        <p className="text-[var(--c4)] underline">Supported Languages</p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        hidden
        onChange={(e) => handleFile(e.target.files)}
      />
    </div>
  );
}