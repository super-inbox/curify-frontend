"use client";
import { trackTaskProject } from "@/services/taskTracking";

import React, { useEffect, useState, useRef } from "react";
import { Link } from "@/i18n/navigation";
import { useRouter, useParams } from "next/navigation";
import { Tab } from "@headlessui/react";
import clsx from "clsx";
import { Music2 } from "lucide-react";
import ExportDialog from "../../../_componentForPage/ExportDialog";
import AslUnverifiedNotice from "../../../_components/AslUnverifiedNotice";
import AslNoResultNotice from "../../../_components/AslNoResultNotice";
import { ProjectDetails } from "@/types/segments";
import { projectService } from "@/services/projects";
import { useSetAtom } from "jotai";
import { jobTypeAtom, modalAtom, topUpContextAtom } from "@/app/atoms/atoms";
import { CLEAN_MASTER_UNLOCK_CREDITS } from "@/lib/pricing";
import { useTracking } from "@/services/useTracking";
import { File } from "@/types/projects";

const TEXT_ONLY_JOB_TYPES = new Set(["video_transcript", "video_summarizer"]);

export default function ProjectDetailsPage() {
  const params = useParams();
  const locale = Array.isArray(params.locale) ? params.locale[0] : params.locale;
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const router = useRouter();
  const sourceVideoRef = useRef<HTMLVideoElement>(null);
  const resultVideoRef = useRef<HTMLVideoElement>(null);
  const seekAslInterval = (seconds: number) => {
    for (const video of [sourceVideoRef.current, resultVideoRef.current]) {
      if (!video) continue;
      const seek = () => { video.currentTime = seconds; };
      if (video.readyState >= 1) seek();
      else video.addEventListener("loadedmetadata", seek, { once: true });
    }
    (resultVideoRef.current ?? sourceVideoRef.current)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const [projectDetails, setProjectDetails] = useState<ProjectDetails | null>(null);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [exportFiles, setExportFiles] = useState<File[]>([]);
  // Mock "Publish to TikTok" — no backend wiring or event logging yet; clicking
  // shows a transient "coming soon" note.
  const [showTiktokNote, setShowTiktokNote] = useState(false);
  const [modifiedSegments, setModifiedSegments] = useState<Record<number, string>>({});
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);

  const setJobType = useSetAtom(jobTypeAtom);
  const setModal = useSetAtom(modalAtom);
  const { track } = useTracking();
  const setTopUpContext = useSetAtom(topUpContextAtom);
  const [unlockingClean, setUnlockingClean] = useState(false);
  const [cleanUrl, setCleanUrl] = useState<string | null>(null);
  const [unlockNote, setUnlockNote] = useState<string | null>(null);

  // Keep the project id joinable to the job/credit ledger. No signed URLs,
  // filenames or translated content enter analytics. This records intent,
  // not proof that the browser finished saving a file.
  const trackDownload = () => {
    if (id) trackTaskProject(id, "download");
    if (!id) return;
    track({ contentId: id, contentType: "menu_link", actionType: "download" });
  };

  /** Buy the unwatermarked master of this video.
   *
   *  Same endpoint and same contract as the image workbench — the mark differs
   *  by medium, the entitlement does not. Not payable from the free signup
   *  grant, so NEEDS_PURCHASED_CREDITS routes to a top-up exactly as an empty
   *  balance would. */
  const unlockClean = async () => {
    if (!id || unlockingClean) return;
    setUnlockNote(null);
    setUnlockingClean(true);
    try {
      const res = await projectService.removeWatermark(id);
      if (!res?.success) {
        if (
          res?.code === "INSUFFICIENT_CREDITS" ||
          res?.code === "NEEDS_PURCHASED_CREDITS"
        ) {
          setUnlockNote(res.message || "Top up to remove the watermark.");
          track({
            contentId: "paywall:clean-video-unlock",
            contentType: "topic_capsule",
            actionType: "click",
          });
          setTopUpContext({
            required: res.points_required ?? CLEAN_MASTER_UNLOCK_CREDITS,
            available: res.balance ?? 0,
            jobLabel: "Watermark-free download",
            surface: "clean-video-unlock",
          });
          setModal("topup");
          return;
        }
        throw new Error(res?.message || "Unlock failed");
      }
      if (res.download_url) {
        setCleanUrl(res.download_url);
        trackDownload();
        const a = document.createElement("a");
        a.href = res.download_url;
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch {
      setUnlockNote("Couldn't remove the watermark. Please try again.");
    } finally {
      setUnlockingClean(false);
    }
  };

  const buildExportFiles = (data: ProjectDetails): File[] => {
    const extractFileName = (url: string) => {
      try {
        return decodeURIComponent(new URL(url).pathname.split("/").pop() || "download");
      } catch {
        return "download";
      }
    };

    const files: File[] = [];

    if (data.final_video_signed_url) {
      files.push({
        name: extractFileName(data.final_video_signed_url),
        type: "MP4",
        downloadUrl: data.final_video_signed_url,
      });
    }

    if (data.final_video_signed_url_withwatermark) {
      files.push({
        name: extractFileName(data.final_video_signed_url_withwatermark),
        type: "MP4",
        downloadUrl: data.final_video_signed_url_withwatermark,
      });
    }

    if (data.srt_signed_url) {
      files.push({
        name: extractFileName(data.srt_signed_url),
        type: "SRT",
        downloadUrl: data.srt_signed_url,
      });
    }

    if (data.txt_signed_url) {
      files.push({
        name: extractFileName(data.txt_signed_url),
        type: "TXT",
        downloadUrl: data.txt_signed_url,
      });
    }

    return files;
  };

  useEffect(() => {
    const loadProject = async () => {
      if (!id || typeof id !== "string") {
        console.error("Missing project id in route params");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);

        const data = await projectService.getProject(id);
        try {
          const draft = JSON.parse(localStorage.getItem(`segment-draft:${id}`) || "null");
          if (draft?.project_id === id && draft.edits) {
            const edits: Record<number, string> = {};
            data.segments = (data.segments || []).map(seg => {
              const edit = draft.edits[seg.segment_id];
              if (edit && edit.start === seg.start && edit.end === seg.end && edit.original === seg.original && edit.base === seg.translated && typeof edit.text === "string") {
                edits[seg.segment_id] = edit.text;
                return {...seg, translated: edit.text};
              }
              return seg;
            });
            setModifiedSegments(edits);
          }
        } catch { /* An unavailable browser store must not block project playback. */ }
        setProjectDetails(data);
        setExportFiles(buildExportFiles(data));

        if (data.job_settings?.job_type !== "costume_tryon") localStorage.setItem("selectedProjectDetails", JSON.stringify(data));
      } catch (err) {
        console.error("Failed to load project by id:", err);

        // fallback to cache only if it matches the same project id
        try {
          const cached = localStorage.getItem("selectedProjectDetails");
          if (cached) {
            const parsed = JSON.parse(cached) as ProjectDetails;
            if (parsed?.project_id === id && !id.startsWith("costume_")) {
              setProjectDetails(parsed);
              setExportFiles(buildExportFiles(parsed));
            }
          }
        } catch (cacheErr) {
          console.error("Failed to parse project data from localStorage:", cacheErr);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadProject();
  }, [id]);

  const updateTranslation = (segmentId: number, newText: string) => {
    if (!projectDetails) return;

    setStatusMessage("");
    const updatedSegments = projectDetails.segments.map(seg => seg.segment_id === segmentId ? {...seg, translated: newText} : seg);
    setProjectDetails({...projectDetails, segments: updatedSegments});
    setModifiedSegments(prev => ({...prev, [segmentId]: newText}));
  };

  const handleSave = () => {
    if (!projectDetails) return;
    try {
      const old = JSON.parse(localStorage.getItem(`segment-draft:${id}`) || "null");
      const cached = JSON.parse(localStorage.getItem("selectedProjectDetails") || "null");
      const edits = Object.fromEntries(Object.entries(modifiedSegments).map(([key,text]) => {
        const seg = projectDetails.segments.find(s => s.segment_id === Number(key))!;
        const base = old?.edits?.[key]?.base ?? cached?.segments?.find((s: {segment_id:number}) => s.segment_id === seg.segment_id)?.translated ?? seg.translated;
        return [key,{text,base,start:seg.start,end:seg.end,original:seg.original}];
      }));
      localStorage.setItem(`segment-draft:${id}`, JSON.stringify({project_id:id, edits}));
    } catch { setStatusMessage("Could not save on this device. Keep this page open to retain edits."); return; }
    setStatusMessage("Draft saved on this device. Regenerate submits edits to update the video.");
  };

  const handleReprocess = async () => {
    if (!projectDetails) return;

    const updatedSegments = Object.entries(modifiedSegments).map(
      ([index, translatedUpdated]) => {
        const seg = projectDetails.segments.find(s => s.segment_id === Number(index))!;

        return {
          segment_id: seg.segment_id,
          line_number: seg.line_number,
          translated_updated: translatedUpdated,
          original_updated: null,
        };
      }
    );

    try {
      const res = await projectService.reprocessProjectWithSegments(
        projectDetails.project_id,
        updatedSegments
      );
      const projectId = "data" in res ? res.data.project_id : (res as any).project_id;

      try { localStorage.removeItem(`segment-draft:${id}`); } catch { /* Navigation can proceed without browser storage. */ }
      setModifiedSegments({});
      setJobType("reprocessing");
      router.push(`/${locale}/magic/${projectId}/`);
    } catch (err) {
      console.error("Failed to send reprocess request:", err);
      alert("Error submitting reprocess request.");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white p-4 pt-16 sm:p-6 lg:pt-6 flex flex-col">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 bg-gray-200 text-black px-4 py-2 rounded hover:bg-gray-300 transition-colors cursor-pointer"
          >
            <img src="/icons/arrow_left.svg" alt="Back" className="w-4 h-4" />
            Return to Workspace
          </Link>
        </div>
        <div className="text-gray-600">Loading project details...</div>
      </div>
    );
  }

  if (!projectDetails) {
    return (
      <div className="min-h-screen bg-white p-4 pt-16 sm:p-6 lg:pt-6 flex flex-col">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 bg-gray-200 text-black px-4 py-2 rounded hover:bg-gray-300 transition-colors cursor-pointer"
          >
            <img src="/icons/arrow_left.svg" alt="Back" className="w-4 h-4" />
            Return to Workspace
          </Link>
        </div>
        <div className="text-red-600">Unable to load project details.</div>
      </div>
    );
  }

  if (projectDetails.job_settings?.job_type === "costume_tryon") {
    const url = projectDetails.final_video_signed_url;
    return (
      <main className="mx-auto max-w-xl p-6">
        <Link href="/workspace" className="text-indigo-700">← Return to Workspace</Link>
        <h1 className="my-5 text-xl font-semibold">{projectDetails.name}</h1>
        {url ? (
          <>
            <video controls playsInline src={url} className="mx-auto max-h-[65vh] rounded-xl" />
            <a className="mt-4 block text-center text-indigo-700 underline" href={url} download>Download video</a>
          </>
        ) : <p>Video unavailable. Check the project status in Workspace.</p>}
      </main>
    );
  }

  // Text-only result page for transcript and summarizer jobs
  if (TEXT_ONLY_JOB_TYPES.has(projectDetails.job_type ?? "")) {
    const isTranscript = projectDetails.job_type === "video_transcript";
    const label = isTranscript ? "Transcript" : "Summary";

    return (
      <div className="min-h-screen bg-white p-4 pt-16 sm:p-6 lg:pt-6 max-w-3xl mx-auto">
        <Link
          href="/workspace"
          className="inline-flex items-center gap-2 bg-gray-200 text-black px-4 py-2 rounded hover:bg-gray-300 transition-colors cursor-pointer mb-8"
        >
          <img src="/icons/arrow_left.svg" alt="Back" className="w-4 h-4" />
          Return to Workspace
        </Link>

        <h1 className="text-2xl font-bold mb-1">{projectDetails.name}</h1>
        <p className="text-sm text-gray-500 mb-8">{label} ready</p>

        <div className="flex flex-col gap-4">
          {projectDetails.srt_signed_url && (
            <a
              href={projectDetails.srt_signed_url}
              onClick={trackDownload}
              download
              className="inline-flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-4 shadow-sm hover:shadow-md transition"
            >
              <span className="text-2xl">📄</span>
              <div>
                <p className="font-semibold text-neutral-800">Download SRT</p>
                <p className="text-xs text-neutral-500">Timestamped transcript file</p>
              </div>
            </a>
          )}
          {projectDetails.txt_signed_url && (
            <a
              href={projectDetails.txt_signed_url}
              onClick={trackDownload}
              download
              className="inline-flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-4 shadow-sm hover:shadow-md transition"
            >
              <span className="text-2xl">📝</span>
              <div>
                <p className="font-semibold text-neutral-800">Download TXT</p>
                <p className="text-xs text-neutral-500">Plain text {label.toLowerCase()}</p>
              </div>
            </a>
          )}
          {!projectDetails.srt_signed_url && !projectDetails.txt_signed_url && (
            <p className="text-gray-500">No files available yet. Please check back shortly.</p>
          )}
        </div>
      </div>
    );
  }

  if (projectDetails.asl_delivery_status === "no_result") {
    return <div className="min-h-screen flex items-center justify-center p-6">
      <AslNoResultNotice onUpload={() => router.push(`/${locale || "en"}/tools/asl-video-translator`)} />
    </div>;
  }

  return (
    <>
      <div className="min-h-screen bg-white p-4 pt-16 sm:p-6 lg:pt-6 flex flex-col">
        {/* Renders only for ASL jobs; a no-op for every other job type. */}
        <AslUnverifiedNotice runtimeConfig={projectDetails.runtime_config && { ...projectDetails.runtime_config, asl_delivery_status: projectDetails.asl_delivery_status }} onSeek={seekAslInterval} />
        <div className="flex justify-between items-center mb-6">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 bg-gray-200 text-black px-4 py-2 rounded hover:bg-gray-300 transition-colors cursor-pointer"
          >
            <img src="/icons/arrow_left.svg" alt="Back" className="w-4 h-4" />
            Return to Workspace
          </Link>

          <div className="flex items-center">
            <h2 className="text-2xl font-bold">Video Preview</h2>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 flex-grow">
          <div className="lg:w-2/3 w-full flex flex-col justify-between">
            <div>
              <div className="grid grid-cols-2 mb-2">
                <div className="bg-[#ede9fe] text-purple-800 font-semibold px-4 py-2 rounded-t-lg">
                  Auto Detect
                </div>
                <div className="bg-[#e0f2fe] text-sky-800 font-semibold px-4 py-2 rounded-t-lg">
                  Translated
                </div>
              </div>

              <div className="grid grid-cols-2 gap-y-2 bg-white text-sm">
                {projectDetails.segments
                  .sort((a, b) => a.segment_id - b.segment_id)
                  .map((seg) => {
                    const modified = modifiedSegments[seg.segment_id] !== undefined;

                    return (
                      <React.Fragment key={seg.line_number}>
                        <div className="px-4 py-1.5 whitespace-pre-line">{seg.original}</div>
                        <div
                          className={clsx(
                            "px-4 py-1.5 whitespace-pre-line border rounded-md focus:outline-none",
                            modified
                              ? "border-yellow-400 bg-yellow-50"
                              : "border-transparent hover:border-gray-300"
                          )}
                          contentEditable
                          suppressContentEditableWarning
                          onBlur={(e) => updateTranslation(seg.segment_id, e.currentTarget.textContent || "")}
                        >
                          {seg.translated}
                        </div>
                      </React.Fragment>
                    );
                  })}
              </div>
            </div>

            <div className="flex flex-col items-center gap-2 mt-8">
              <div className="flex gap-4">
                <button
                  onClick={handleSave}
                  className="bg-white text-blue-600 px-4 py-2 rounded-lg text-base border border-blue-600 hover:bg-blue-50 cursor-pointer"
                >
                  Save
                </button>
                <button
                  onClick={handleReprocess}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-base hover:bg-blue-700 cursor-pointer"
                >
                  Regenerate
                </button>
              </div>

              <div className="text-sm text-gray-600 mt-1">
                {Object.keys(modifiedSegments).length > 0
                  ? `${Object.keys(modifiedSegments).length} line(s) updated`
                  : "No changes yet"}
                {statusMessage && (
                  <span className="ml-2 text-green-600 font-medium">{statusMessage}</span>
                )}
              </div>
            </div>
          </div>

          <div className="lg:w-1/3 w-full flex flex-col justify-between">
            <Tab.Group>
              <Tab.List className="flex space-x-1 rounded-xl bg-gray-200 p-1">
                <Tab
                  className={({ selected }) =>
                    clsx("w-full py-2 text-sm font-medium leading-5 text-blue-700 rounded-lg", {
                      "bg-white shadow": selected,
                    })
                  }
                >
                  Original Video
                </Tab>
                <Tab
                  className={({ selected }) =>
                    clsx("w-full py-2 text-sm font-medium leading-5 text-blue-700 rounded-lg", {
                      "bg-white shadow": selected,
                    })
                  }
                >
                  Translated Video
                </Tab>
              </Tab.List>

              <Tab.Panels className="mt-4">
                <Tab.Panel className="aspect-[16/9] relative bg-black rounded-xl overflow-hidden">
                  {projectDetails.original_video_signed_url ? (
                    <video ref={sourceVideoRef}
                      src={projectDetails.original_video_signed_url}
                      controls
                      className="absolute w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white">
                      Original video not available
                    </div>
                  )}
                </Tab.Panel>

                <Tab.Panel className="aspect-[16/9] relative bg-black rounded-xl overflow-hidden">
                  {projectDetails.final_video_signed_url ? (
                    <video ref={resultVideoRef}
                      src={projectDetails.final_video_signed_url}
                      controls
                      className="absolute w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white">
                      Translated video not available
                    </div>
                  )}
                </Tab.Panel>
              </Tab.Panels>
            </Tab.Group>

            {projectDetails?.watermarked && (
              <div className="mt-6 flex flex-col items-center gap-1">
                {cleanUrl ? (
                  <a
                    href={cleanUrl}
                    onClick={trackDownload}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-blue-600 bg-white px-4 py-2 text-sm text-blue-600 hover:bg-blue-50"
                  >
                    Download without watermark
                  </a>
                ) : (
                  <button
                    onClick={unlockClean}
                    disabled={unlockingClean}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-blue-600 bg-white px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 disabled:opacity-60"
                  >
                    {unlockingClean
                      ? "Removing…"
                      : `Download without watermark · ${CLEAN_MASTER_UNLOCK_CREDITS} credits`}
                  </button>
                )}
                {unlockNote && (
                  <p className="text-xs text-neutral-500">{unlockNote}</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap justify-center items-center gap-3 mt-6">
              <button
                onClick={() => setIsExportDialogOpen(true)}
                className="bg-white text-blue-600 px-4 py-2 rounded-lg text-base border border-blue-600 hover:bg-blue-50 inline-flex items-center gap-2 cursor-pointer"
              >
                <img
                  src="/icons/output.svg"
                  alt="Export"
                  className="w-4 h-4"
                  style={{
                    filter:
                      "invert(34%) sepia(85%) saturate(3029%) hue-rotate(204deg) brightness(92%) contrast(92%)",
                  }}
                />
                Export
              </button>

              {/* Publish to TikTok — mock for now (no backend, no event logging). */}
              <button
                type="button"
                onClick={() => {
                  setShowTiktokNote(true);
                  setTimeout(() => setShowTiktokNote(false), 3000);
                }}
                className="bg-white text-[#fe2c55] px-4 py-2 rounded-lg text-base border border-[#fe2c55] hover:bg-[#fff0f3] inline-flex items-center gap-2 cursor-pointer"
              >
                <Music2 className="w-4 h-4" />
                Publish to TikTok
              </button>
            </div>
            {showTiktokNote && (
              <p className="mt-2 text-center text-sm text-neutral-500">
                TikTok publishing is coming soon.
              </p>
            )}
          </div>
        </div>
      </div>

      {isExportDialogOpen && (
        <ExportDialog
          isOpen={isExportDialogOpen}
          onClose={() => setIsExportDialogOpen(false)}
          onDownload={trackDownload}
          files={exportFiles}
        />
      )}
    </>
  );
}
