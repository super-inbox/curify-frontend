"use client";

import { useState } from "react";
import { ImageIcon, Download, Loader2 } from "lucide-react";
import type { MBTIType } from "@/lib/mbti-meta";
import { getMbtiMeta } from "@/lib/mbti-meta";
import { useTracking } from "@/services/useTracking";
import { getCanonicalUrl } from "@/lib/canonical";

const CAPTIONS: Record<string, string> = {
  INTJ: "Rare. Strategic. Always 10 steps ahead. 🧠",
  INTP: "The mind that never stops asking 'but why?' 🔍",
  ENTJ: "Born to lead, built to win. 🚀",
  ENTP: "I don't argue — I upgrade the conversation. ⚡",
  INFJ: "The rarest type. Vision meets empathy. 🌟",
  INFP: "Small in noise. Large in impact. 🌙",
  ENFJ: "The one who makes everyone feel seen. ✨",
  ENFP: "Pure energy. Infinite ideas. Zero boring days. 🌈",
  ISTJ: "Reliable. Precise. Absolutely unshakeable. 🏔",
  ISFJ: "The quiet force that holds everything together. 🛡",
  ESTJ: "Gets things done. Every single time. 📋",
  ESFJ: "The person everyone calls when things go wrong. 💛",
  ISTP: "Cool head. Sharp hands. Zero drama. 🔧",
  ISFP: "Living art. Feeling everything. Sharing beauty. 🎨",
  ESTP: "Born for the moment. Thrives in the chaos. 🔥",
  ESFP: "The reason the room lights up. 🎉",
};

export default function MBTIPosterShare({ mbti, locale }: { mbti: MBTIType; locale: string }) {
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [name, setName] = useState("");
  const { track } = useTracking();

  const meta = getMbtiMeta(mbti, locale);
  const namePrefix = name.trim() ? `${name.trim()} got` : "I got";
  const caption = `${namePrefix} ${mbti} — ${meta.tagline}!\n\n${CAPTIONS[mbti] ?? ""}\n\nExplore the ${mbti} guide 👉 ${getCanonicalUrl(locale, `/personality/${mbti}`)}`;

  const posterUrl = name.trim()
    ? `/api/personality-poster?type=${mbti}&locale=${locale}&name=${encodeURIComponent(name.trim())}`
    : `/api/personality-poster?type=${mbti}&locale=${locale}`;

  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const handleShare = async () => {
    setStatus("loading");
    try {
      const res = await fetch(posterUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (!blob.type.startsWith("image/")) throw new Error("Invalid poster response");
      const file = new File([blob], `${mbti}-personality.png`, { type: blob.type });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${mbti} — ${meta.tagline}`, text: caption });
        track({ contentId: mbti, contentType: "mbti_quiz", actionType: "share" });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${mbti}-personality-card.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        // Download requested, not proof of a saved file or published post.
        track({ contentId: mbti, contentType: "mbti_quiz", actionType: "download" });
      }
      setStatus("done");
    } catch (error) {
      setStatus(error instanceof Error && error.name === "AbortError" ? "idle" : "error");
    }
  };
  const copyCaption = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setCopyFailed(false);
      track({ contentId: `${mbti}:poster-caption`, contentType: "mbti_quiz", actionType: "copy" });
    } catch { setCopied(false); setCopyFailed(true); }
  };

  return (
    <div className="rounded-xl border border-dashed border-purple-300 bg-purple-50/60 p-4">
      {/* Poster preview + name input row */}
      <div className="mb-3 flex items-center gap-3">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-neutral-100 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={posterUrl}
            alt="Your personality poster"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-neutral-800 mb-1.5">Preview your personality poster</p>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Add your name (optional)"
            maxLength={30}
            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-300"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleShare}
        disabled={status === "loading"}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-purple-700 disabled:opacity-60"
      >
        {status === "loading" ? (
          <><Loader2 className="h-4 w-4 animate-spin" /> Preparing…</>
        ) : status === "done" ? (
          <><Download className="h-4 w-4" /> Request completed</>
        ) : (
          <><ImageIcon className="h-4 w-4" /> Save &amp; Share Poster</>
        )}
      </button>

      {status === "error" && <p role="alert" className="mt-2 text-sm text-red-700">Could not prepare the poster. Please try again.</p>}
      <label className="mt-3 block text-xs font-medium text-neutral-600" htmlFor="mbti-caption">Share caption and page link</label>
      <textarea id="mbti-caption" readOnly value={caption} rows={5} className="mt-1 w-full rounded-lg border border-neutral-200 bg-white p-2 text-xs text-neutral-700" />
      <button type="button" onClick={copyCaption} className="mt-2 text-sm font-semibold text-purple-700 underline">{copied ? "Caption copied" : "Copy caption"}</button>
      <p className="mt-2 text-xs text-neutral-500" aria-live="polite">{copyFailed ? "Copy is unavailable here. Select the caption above and copy it manually." : copied ? "Paste the caption into your own post." : "Sharing opens your device’s options, or requests a poster download."}</p>
    </div>
  );
}
