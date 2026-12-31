"use client";

import { navigateToAwaitingCredits } from "@/lib/awaitingCredits";


import { useAtomValue, useSetAtom } from "jotai";
import { userAtom, drawerAtom, clientMountedAtom } from "@/app/atoms/atoms";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Loader2, Upload as UploadIcon, Wand2, Download, Share2, X } from "lucide-react";
import CdnVideo from "@/app/[locale]/_components/CdnVideo";
import { costumeTryonService } from "@/services/costumeTryon";
import { useTracking } from "@/services/useTracking";
import { trackFirstGeneration } from "@/services/funnelEvents";

// 3 pre-rendered demo clips (9:16). CdnVideo rewrites these relative /video
// paths to the CDN host. Muted + loop so the row auto-plays as an eye-catcher.
const DEMO_VIDEOS = [
  "/video/costume_tryon/haaland_male_dynasty_tryon.mp4",
  "/video/costume_tryon/haaland_female_dynasty_tryon.mp4",
  "/video/costume_tryon/bellingham_male_dynasty_tryon.mp4",
];

const MAX_FILE_BYTES = 12 * 1024 * 1024;

export default function CostumeTryonGenerate() {
  const user = useAtomValue(userAtom);
  const mounted = useAtomValue(clientMountedAtom);
  const setDrawer = useSetAtom(drawerAtom);
  const t = useTranslations("costumeTryon");
  return (
    <div className="mx-auto max-w-3xl text-left">
      {/* Hero */}
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold text-[var(--c1)] sm:text-3xl">
          {t("title")}
        </h2>
        <p className="mt-2 text-base text-neutral-600">
          {t("description")}
        </p>
      </div>

      {/* Demo videos — 9:16, muted/loop autoplay row */}
      <div className="mb-10 grid grid-cols-3 gap-2 sm:gap-4">
        {DEMO_VIDEOS.map((src) => (
          <CdnVideo
            key={src}
            src={src}
            className="aspect-[9/16] w-full rounded-xl border border-neutral-200 bg-black object-cover shadow-sm"
            muted
            loop
            playsInline
            controls
            autoPlay
          />
        ))}
      </div>

      {mounted && user?.user_id ? (
        <Generator key={user.user_id} />
      ) : (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 text-center">
          <button type="button" disabled={!mounted} onClick={() => setDrawer("signin")}
            className="w-full rounded-lg bg-[#5a50e5] px-4 py-3 font-semibold text-white hover:bg-[#463bd1]">
            {t("signIn")}
          </button>
          <p className="mt-3 text-sm text-neutral-600">{t("accountHint")}</p>
        </div>
      )}
    </div>
  );
}

function Generator() {
  const t = useTranslations("costumeTryon");
  const { track } = useTracking();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [gender, setGender] = useState<"male" | "female">("female");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  const canGenerate = !!file && !isGenerating;

  const onPickFile = (f: File | null) => {
    setError(null);
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Please choose an image file (JPG or PNG).");
      return;
    }
    if (f.size > MAX_FILE_BYTES) {
      setError("That image is over 12MB — please choose a smaller photo.");
      return;
    }
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setResultUrl(null);
  };

  const clearFile = () => {
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleGenerate = async () => {
    if (!canGenerate || !file) return;
    setError(null);
    setPending(null);
    setProjectId(null);
    setResultUrl(null);
    setIsGenerating(true);
    setProgress("Creating your video… This usually takes 1–2 minutes.");
    try {
      track({
        contentId: "chinese-costume-tryon:generate",
        contentType: "tool_card",
        actionType: "generate",
      });
      const res = await costumeTryonService.generate({
        file,
        gender,
      });
      if (!res.project_id) {
        throw new Error(res.message || "Couldn't start your costume video.");
      }
      setProjectId(res.project_id);
      const url = await costumeTryonService.pollResult(res.project_id);
      trackFirstGeneration("costume-tryon");
      setResultUrl(url);
    } catch (e) {
      if (navigateToAwaitingCredits(e)) return;
      if ((e as { pending?: boolean } | undefined)?.pending) {
        // Render is still running server-side; it will be emailed. Reassure, don't error.
        setPending(
          `Check Workspace for the latest status. We'll email you when your video is ready.`,
        );
      } else {
        setError(e instanceof Error ? e.message : "Costume video generation failed. Please try again.");
      }
    } finally {
      setIsGenerating(false);
      setProgress(null);
    }
  };

  const handleShare = async () => {
    if (!resultUrl) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "My Chinese dynasty costume video",
          text: "I tried on 5,000 years of Chinese fashion with Curify AI ✨",
          url: resultUrl,
        });
        return;
      } catch {
        /* user cancelled — fall through to clipboard */
      }
    }
    try {
      await navigator.clipboard.writeText(resultUrl);
      alert("Link copied to clipboard!");
    } catch {
      /* clipboard unavailable — no-op */
    }
  };

  const genderBtn = (value: "male" | "female", label: string) => (
    <button
      type="button"
      onClick={() => setGender(value)}
      aria-pressed={gender === value}
      className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
        gender === value
          ? "bg-white text-purple-700 shadow-sm"
          : "text-neutral-500 hover:text-neutral-700"
      }`}
    >
      {label}
    </button>
  );

  return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        {/* Photo picker */}
        <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
          Your photo <span className="text-purple-600">*</span>
        </label>
        {previewUrl ? (
          <div className="relative inline-block overflow-hidden rounded-xl border border-neutral-300 bg-neutral-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Your upload" className="block max-h-48 w-auto object-contain" />
            <button
              type="button"
              onClick={clearFile}
              aria-label="Remove photo"
              className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              if (!dragging) setDragging(true);
            }}
            onDragEnter={(e) => e.preventDefault()}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              onPickFile(e.dataTransfer.files?.[0] ?? null);
            }}
            className={`flex h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center transition-colors ${
              dragging
                ? "border-purple-500 bg-purple-100 ring-2 ring-purple-300"
                : "border-purple-300 bg-purple-50/50 hover:bg-purple-50"
            }`}
          >
            <UploadIcon className="h-6 w-6 text-purple-500" />
            <span className="text-sm font-semibold text-purple-700">
              {dragging ? "Drop your photo to start" : "Upload or drop a portrait photo"}
            </span>
            <span className="text-xs text-neutral-500">Free. JPG or PNG, up to 12MB.</span>
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
        />

        {/* Gender toggle */}
        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-semibold text-neutral-700">Costume style</label>
          <div className="flex gap-1 rounded-xl bg-neutral-100 p-1">
            {genderBtn("female", "Female 👘")}
            {genderBtn("male", "Male 🀄")}
          </div>
        </div>

        <p className="mt-4 text-sm text-neutral-600">{t("accountHint")}</p>
        <p className="mt-1 text-xs text-neutral-500">{t("retention")}</p>
        {projectId && (
          <Link className="mt-3 block text-sm text-indigo-700 underline" href="/workspace">
            {t("workspace")} · {projectId.slice(-8)}
          </Link>
        )}

        {/* Generate */}
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!canGenerate}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#5a50e5] to-[#7f76ff] px-4 py-3 font-bold text-white shadow-lg transition-opacity duration-300 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
          {isGenerating ? "Generating…" : "Generate my costume video"}
        </button>
        {progress && (
          <p className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-700">
            <Loader2 className="h-4 w-4 animate-spin" /> {progress}
          </p>
        )}
        {pending && (
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            ✅ {pending}
          </p>
        )}
        {error && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        {resultUrl && (
          <div className="mt-6">
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <video
              src={resultUrl}
              controls
              autoPlay
              loop
              playsInline
              className="mx-auto aspect-[9/16] max-h-[520px] w-auto rounded-2xl border border-neutral-200 bg-black"
            />
            <div className="mt-3 flex gap-2">
              <a
                href={resultUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#5a50e5] to-[#7f76ff] px-4 py-2 text-center font-semibold text-white shadow-lg transition-opacity hover:opacity-90"
              >
                <Download className="h-4 w-4" /> Download
              </a>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-4 py-2 text-center font-semibold text-purple-700 transition-colors hover:bg-purple-100"
              >
                <Share2 className="h-4 w-4" /> Share
              </button>
            </div>
          </div>
        )}
      </div>
  );
}
