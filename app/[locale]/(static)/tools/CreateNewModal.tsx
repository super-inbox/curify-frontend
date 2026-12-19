// CreateNewModal.tsx
"use client";
import { trackTaskStage, rememberTaskProject } from "@/services/taskTracking";

import { MATERIAL_KEY, readVideoMaterial, videoPlaybackUrl, VIDEO_TASKS } from "@/lib/material-video";
import { youtubeSource } from "@/lib/searchQuality";
import { useAtom } from "jotai";
import {
  modalAtom,
  userAtom,
  drawerAtom,
  createJobContextAtom,
} from "@/app/atoms/atoms";
import Modal from "../../_components/Modal";
import Upload from "../../_components/Upload";
import VideoSourceTabs, {type VideoSource} from "../../_components/VideoSourceTabs";
import CameraVideoInput from "../../_components/CameraVideoInput";
import type { CameraTake } from "@/lib/media/use-camera-recording";
import { useLocale } from "next-intl";
import { useTracking } from "@/services/useTracking";
import { useEffect, useRef, useState } from "react";
import Options from "../../_components/Options";
import { AslCreditQuote } from "./AslCreditQuote";
import BtnP from "../../_components/button/ButtonPrimary";
import { useRouter } from "@/i18n/navigation";
import { projectService } from "@/services/projects";
import { videoService } from "@/services/video";
import { authService } from "@/services/auth";
import { getLangCode, languages } from "@/lib/language_utils";
import type { SubtitleFormat, AudioOption } from "@/types/projects";
import type { BackendJobType } from "@/types/projects";
import { getJobUiConfig, estimateJobCost, ASL_VOICEOVER_CREDITS_PER_MINUTE } from "@/lib/create-job-ui";
import toast from "react-hot-toast";
import LegacyCreateNewModal from "./LegacyCreateNewModal";
import VideoTaskConfigPreview from "../../_components/VideoTaskConfigPreview";
import {useVideoTaskExperiment, trackVideoTaskEvent} from "@/lib/use-video-task-experiment";
import { Hand, Captions, Languages } from "lucide-react";

const TASK_ICONS = { asl: Hand, subtitles: Captions, dubbing: Languages };

export function CreateNewModalV2() {
  const router = useRouter();
  const zh = useLocale() === "zh";
  const { trackAction } = useTracking();
  const [inputMode, setInputMode] = useState<VideoSource>("file");
  const cameraOpen = inputMode === "camera";
  const cameraEpoch = useRef(0);
  const [modalState, setModalState] = useAtom(modalAtom);
  const [user] = useAtom(userAtom);
  const [, setDrawerState] = useAtom(drawerAtom);

  const [jobCtx, setJobCtx] = useAtom(createJobContextAtom);
  const importedMaterial = useRef<string | null>(null);
  const materialFile = useRef<File | null>(null);
  const [materialVersion, setMaterialVersion] = useState(0);
  useEffect(() => { const refresh = (event: Event) => { materialFile.current = (event as CustomEvent).detail?.file ?? null; setMaterialVersion(v => v + 1); }; window.addEventListener("curify-material-ready", refresh); return () => window.removeEventListener("curify-material-ready", refresh); }, []);
  const [materialTask, setMaterialTask] = useState<string | null>(null);
  const materialOwner = useRef(user?.user_id);
  useEffect(() => {
    if (materialOwner.current !== user?.user_id && materialTask) {
      setModalState(null);
      setMaterialTask(null);
      try { sessionStorage.removeItem(MATERIAL_KEY); } catch {}
    }
    materialOwner.current = user?.user_id;
  }, [user?.user_id, materialTask]);
  const job_type: BackendJobType = (jobCtx?.job_type as BackendJobType) ?? "subtitle_only";
  const ui = getJobUiConfig(job_type);

  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoBlobUrl, setVideoBlobUrl] = useState<string>("");
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState("");
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [taskConfirmed, setTaskConfirmed] = useState(true);
  const [hoverTask,setHoverTask]=useState<string|null>(null);
  const hoverTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  function clearTaskPreview(){if(hoverTimer.current!==null){clearTimeout(hoverTimer.current);hoverTimer.current=null;}setHoverTask(null);}
  function previewTask(task:typeof VIDEO_TASKS[number]){
    if(isStartingRef.current)return;
    if(hoverTimer.current!==null)clearTimeout(hoverTimer.current);
    if(taskConfirmed&&task.job===job_type){setHoverTask(null);return;}
    hoverTimer.current=setTimeout(()=>{hoverTimer.current=null;if(!isStartingRef.current)setHoverTask(task.id);},100);
  }
  function chooseTask(task:typeof VIDEO_TASKS[number]){
    if(isStartingRef.current)return;
    clearTaskPreview();setTaskConfirmed(true);setMaterialTask(task.id);setJobCtx({toolId:task.slug,slug:task.slug,job_type:task.job});
  }
  useEffect(()=>{clearTaskPreview();return()=>{if(hoverTimer.current!==null)clearTimeout(hoverTimer.current);};},[modalState,job_type,user?.user_id]);
  const hoveredTask=VIDEO_TASKS.find(t=>t.id===hoverTask&&(!taskConfirmed||t.job!==job_type));
  const [inputSign, setInputSign] = useState("ase");
  const [hasAudio, setHasAudio] = useState(true);
  const [recordAudio, setRecordAudio] = useState(true);
  const unifiedVideo = VIDEO_TASKS.some(t => t.job === job_type);
  const activeVideoTask = VIDEO_TASKS.find(t => t.job === job_type);
  const submitLabel = activeVideoTask ? (zh ? activeVideoTask.zh : activeVideoTask.en) : ui.ctaLabel;
  const billedMinutes = Math.ceil(Math.max(0, durationSeconds - (ui.freeSecondsPerVideo ?? 0)) / 60);
  const speechWithoutAudio = unifiedVideo && job_type !== "asl_translation" && !hasAudio;
  const [aslVoiceover, setAslVoiceover] = useState<"None" | "Female" | "Male">("None");
  const aslSurcharge = job_type === "asl_translation" && aslVoiceover !== "None" ? ASL_VOICEOVER_CREDITS_PER_MINUTE : 0;
  const cost = estimateJobCost(durationSeconds, { ...ui, ratePerMinute: ui.ratePerMinute + aslSurcharge });
  const [isUploading, setIsUploading] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const isStartingRef = useRef(false);

  const [source, setSource] = useState("Auto Detect");
  const [transto, setTransto] = useState("Select Language");
  const [isSourceOpen, setIsSourceOpen] = useState(false);
  const [isTargetOpen, setIsTargetOpen] = useState(false);
  const sourceRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);

  const [voiceover, setVoiceover] = useState<"Yes" | "No">(ui.allowVoiceover ? "Yes" : "No");
  const [subtitle, setSubtitle] = useState<"None" | "Source" | "Target" | "Bilingual">(
    ui.subtitleOptions.includes("Target") ? "Target" : "None"
  );
  const [requireTranslation, setRequireTranslation] = useState<"Yes" | "No">("No");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [showMissingTargetWarning, setShowMissingTargetWarning] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState<string>("");
  const [isYoutubeUpload, setIsYoutubeUpload] = useState<boolean>(false);
  // Metadata from the lightweight probe (duration/title/thumb) shown as an
  // upfront cost-confirmation card before the full download runs.
  const [youtubeMeta, setYoutubeMeta] = useState<{ duration_seconds: number; title?: string; thumbnail?: string } | null>(null);
  const [probingYoutube, setProbingYoutube] = useState(false);

  // Closing/changing the modal or account invalidates an in-flight camera upload.
  useEffect(() => {
    cameraEpoch.current++;
    setInputMode("file");
    return () => { cameraEpoch.current++; };
  }, [modalState, job_type, user?.user_id]);

  const cameraTrack = (stage: string) => trackAction({ contentId: `${job_type === "asl_translation" ? "asl-video-translator" : jobCtx?.slug || job_type}::camera:${stage}`, contentType: 'menu_link' }, 'click');
  const handleCameraTake = async (take: CameraTake) => {
    const epoch = cameraEpoch.current;
    const result = await videoService.uploadVideo(take.file);
    if (epoch !== cameraEpoch.current) return;
    if (!result?.video_id || !result.blob_url) throw new Error('Upload failed');
    // This is only an upload. Existing settings, quote and Translate button
    // still control paid task creation; preserve the actual browser MIME.
    setVideoId(result.video_id);
    setVideoBlobUrl(result.blob_url);
    setUploadedFile(take.file);
    setHasAudio(recordAudio);
    setLocalPreviewUrl(URL.createObjectURL(take.file));
    setIsYoutubeUpload(false);
    setIsUploading(false);
    applyDuration(take.durationSeconds);
    trackTaskStage('upload');
    cameraTrack('uploaded');
    setModalState('setting');
  };

  useEffect(() => {
    if (modalState === 'add' || modalState === 'setting') return;
    if (materialTask) { try { sessionStorage.removeItem(MATERIAL_KEY); } catch {} }
    setMaterialTask(null);
    setTaskConfirmed(true);setInputSign("ase");setHasAudio(true);
    setLocalPreviewUrl(null);
    setUploadedFile(null);
    setVideoId(null);
    setVideoBlobUrl("");
    setDurationSeconds(0);
    setDuration("");
    setIsUploading(false);
    setIsYoutubeUpload(false);
    setYoutubeMeta(null);
    setProbingYoutube(false);
  }, [modalState]);

  useEffect(() => {
    if (!user?.user_id) return;
    let draft;
    try { draft = readVideoMaterial(sessionStorage.getItem(MATERIAL_KEY), user.user_id); } catch { return; }
    if (!draft) return;
    const token = `${draft.videoId}:${draft.createdAt}`;
    if (importedMaterial.current === token) return;
    const task = VIDEO_TASKS.find(t => t.id === (draft.task ?? "subtitles"))!;
    if (draft.entry !== 'material' && !window.location.pathname.endsWith(`/tools/${task.slug}`)) return;
    if (job_type !== task.job) { setJobCtx({toolId:task.slug,slug:task.slug,job_type:task.job}); return; }
    importedMaterial.current = token;
    setVideoId(draft.videoId); setVideoBlobUrl(draft.url); setLocalPreviewUrl(materialFile.current ? URL.createObjectURL(materialFile.current) : videoPlaybackUrl(draft.url));
    materialFile.current = null;
    setUploadedFile(new File([], 'uploaded-video.mp4')); applyDuration(draft.seconds);
    setTaskConfirmed(draft.task !== null);
    setHasAudio(draft.hasAudio !== false);
    setMaterialTask(task.id); setIsUploading(false); setModalState('setting');
    trackAction({contentId:`material-video:settings:${task.id}`,contentType:'menu_link'},'click');
  }, [user?.user_id, job_type, jobCtx, materialVersion]);

  const remainingCredits =
    ((user as any)?.non_expiring_credits ?? 0) + ((user as any)?.expiring_credits ?? 0);

  // Compute + display the credit cost from a duration in seconds. Shared by
  // the uploaded-file preview (<video onLoadedMetadata>) and the YouTube
  // metadata probe so both show the same upfront "Credits Required" prompt.
  //
  // The arithmetic lives in estimateJobCost (lib/create-job-ui.ts) so it can be
  // tested against the backend formula. This used to be inline and rounded the
  // wrong way — `ceil(max(min,1) * rate)` instead of `max(1, ceil(min)) * rate`,
  // which under-quoted every duration with a part-minute (a 90s translation
  // showed 8 credits and billed 10).
  const applyDuration = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    setDurationSeconds(seconds);

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    setDuration(`${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`);
  };

  const getDuration = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    applyDuration(e.currentTarget.duration);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sourceRef.current && !sourceRef.current.contains(e.target as Node)) setIsSourceOpen(false);
      if (targetRef.current && !targetRef.current.contains(e.target as Node)) setIsTargetOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  useEffect(() => {
    setShowMissingTargetWarning(false);
    setTransto(job_type === "asl_translation" ? "English" : "Select Language");
    setAslVoiceover("None");
    setInputSign("ase");
    setIsSourceOpen(false);
    setIsTargetOpen(false);
    setSource("Auto Detect");

    setVoiceover(ui.allowVoiceover ? "Yes" : "No");

    if (!ui.allowSubtitles) {
      setSubtitle("None");
    } else {
      setSubtitle(ui.subtitleOptions.includes("Target") ? "Target" : ui.subtitleOptions[0] ?? "None");
    }

    setRequireTranslation("No");

    // Clear any YouTube URL / cost preview carried over from another tool.
    setYoutubeUrl(youtubeSource(new URLSearchParams(window.location.search).get("source_url") ?? "") ?? "");
    setYoutubeMeta(null);
    setProbingYoutube(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job_type]);

  const requiresTargetLang = () => {
    if (!ui.showTargetLang) return false;
    if (job_type === "subtitle_only") return requireTranslation === "Yes";
    return true;
  };

  // Step 1 for a YouTube URL: probe metadata (no download) so we can show the
  // cost + gate on credits BEFORE spending time downloading the whole video.
  const handleYoutubeProbe = async () => {
    const url = youtubeUrl.trim();
    if (!url || probingYoutube || isUploading) return;
    const epoch = cameraEpoch.current;
    setProbingYoutube(true);
    try {
      const meta = await videoService.getYoutubeMetadata(url);
      if (epoch !== cameraEpoch.current) return;
      if (!meta || !Number.isFinite(meta.duration_seconds) || meta.duration_seconds <= 0) throw new Error("no duration");
      setYoutubeMeta(meta);
      applyDuration(meta.duration_seconds);
    } catch (error) {
      if (epoch !== cameraEpoch.current) return;
      console.error("YouTube metadata probe failed:", error);
      setYoutubeMeta(null);
      alert("Couldn't read this YouTube video. It may be private, age-restricted, live, or unavailable. Please check the URL.");
    } finally {
      if (epoch === cameraEpoch.current) setProbingYoutube(false);
    }
  };

  // Step 2 (after the user confirms the cost): actually download + process the
  // video, then advance to the settings screen — same as before.
  const handleYoutubeDownload = async () => {
    const url = youtubeUrl.trim();
    if (!url || isUploading || !youtubeMeta) return;
    const epoch = cameraEpoch.current;
    setIsUploading(true);
    setIsYoutubeUpload(true);
    try {
      const result = await videoService.uploadYoutubeVideo(url);
      if (epoch !== cameraEpoch.current) return;
      if (!result || !result.video_id) throw new Error("Invalid response from server");
      setVideoId(result.video_id);
      setVideoBlobUrl(result.blob_url);
      setLocalPreviewUrl(result.blob_url);
      setUploadedFile(new File([], `youtube_${result.video_id}.mp4`));
      setIsUploading(false);
      trackTaskStage("upload");
      setModalState("setting");
    } catch (error) {
      if (epoch !== cameraEpoch.current) return;
      console.error("YouTube upload failed:", error);
      alert("Failed to download YouTube video. Please check the URL and try again.");
      setIsUploading(false);
      setIsYoutubeUpload(false);
    }
  };

  const handleStart = async () => {
    if (!taskConfirmed) return;
    if ((job_type === "asl_translation" && inputSign !== "ase") || speechWithoutAudio) return;
    if (isStartingRef.current || !Number.isFinite(durationSeconds) || durationSeconds <= 0) return;
    clearTaskPreview();
    isStartingRef.current = true;

    try {
      if (job_type === "youtube_subtitles") {
        if (!videoId) return;
      } else {
        if (!uploadedFile || !videoId) return;
      }

      if (requiresTargetLang() && transto === "Select Language") {
        setShowMissingTargetWarning(true);
        return;
      }

      setIsStarting(true);

      const isRemoveSubtitle = subtitle === "Source" && job_type === "subtitle_only";

      let subtitles_enabled: string = "none";
      if (!ui.allowSubtitles) {
        subtitles_enabled = "none";
      } else if (job_type === "asl_translation") {
        subtitles_enabled = "target";
      } else if (job_type === "full_translation") {
        subtitles_enabled = subtitle.toLowerCase();
      } else if (job_type === "subtitle_only") {
        subtitles_enabled = requireTranslation === "Yes" ? subtitle.toLowerCase() : "source";
      } else {
        subtitles_enabled = subtitle.toLowerCase();
      }

      const target_language = requiresTargetLang()
      ? getLangCode(transto)
      : undefined;

      const payload = {
        video_id: videoId,
        job_settings: {
          job_type,
          source_language: ui.showSourceLang
            ? source === "Auto Detect"
              ? "auto"
              : getLangCode(source)
            : "auto",
          target_language,
          ...(job_type === "asl_translation" ? { asl_voiceover: aslVoiceover.toLowerCase() as "none" | "female" | "male" } : {}),
          subtitles_enabled: subtitles_enabled as SubtitleFormat,
          audio_option: (ui.forceAudioOption ?? (ui.allowVoiceover
            ? voiceover === "Yes"
              ? "dubbed"
              : "original"
            : "original")) as AudioOption,
          erase_original_subtitles: isRemoveSubtitle,
          allow_lip_syncing: false,
        },
        project_name:
          uploadedFile?.name ??
          (job_type === "youtube_subtitles" ? `youtube_${videoId}.mp4` : "job"),
      };
      
      if (job_type === "asl_translation") {
        // Confirm against the authoritative billing formula before creating a job.
        // Also prevents a newer voiceover UI submitting to an older backend.
        const quoted = await projectService.estimateFee(durationSeconds, payload.job_settings);
        if (quoted !== cost) {
          toast.error(zh ? "积分报价已变更，请刷新页面后确认。" : "The credit quote has changed. Please refresh and review before submitting.");
          return;
        }
      }

      // print payload
      console.log("createProject payload:", payload);
      console.log("createProject payload JSON:", JSON.stringify(payload, null, 2));
      
      trackTaskStage("attempt");
      const newProject = await projectService.createProject(payload);
      trackVideoTaskEvent("created", "treatment", newProject.project_id);
      trackTaskStage("accepted");
      rememberTaskProject(newProject.project_id);
      if (materialTask && user?.user_id) {
        trackAction({contentId:`material-video:accepted:${materialTask}`,contentType:'menu_link'},'click');
        try { sessionStorage.setItem(`material-project:${user.user_id}:${newProject.project_id}`, JSON.stringify({task:materialTask,stages:[]})); } catch {}
        try { sessionStorage.removeItem(MATERIAL_KEY); } catch {}
        setMaterialTask(null);
      }

      // Thin auth probe before navigating to /magic/<id>. The page is
      // server-gated by the middleware (middleware.ts:45-65) reading
      // NextAuth session cookies, while createProject above used the
      // localStorage Bearer token — the two auth surfaces can expire
      // independently. When only the cookie is stale the API call
      // succeeds (backend queues the job ✓) but the next navigation
      // silently 302s the user back to the locale home. Hit getProfile
      // first; if 401, services/api.ts:86-94 clears localStorage and
      // dispatches `auth:expired`, and we surface the failure here so
      // the user gets an explicit "session expired" toast instead of
      // an unexplained bounce to home.
      try {
        await authService.getProfile();
      } catch {
        setModalState(null);
        toast.error(
          "Your job was submitted, but your session has expired. Please sign in again to track progress."
        );
        setDrawerState("signin");
        return;
      }

      setModalState(null);
      router.replace(`/magic/${newProject.project_id}`);
    } catch (error) {
      trackTaskStage("error");
      alert("Failed to create project.");
      console.error(error);
    } finally {
      setIsStarting(false);
      isStartingRef.current = false;
    }
  };

  // These callbacks belong to one mounted Upload instance. Ignore a response
  // after closing the modal or changing the account/tool.
  let fileUploadEpoch: number | null = null;
  const title = ui.title;
  const videoSources = ui.allowUpload && ui.allowYoutube;
  const selectSource = (mode: VideoSource) => {
    cameraEpoch.current++; setInputMode(mode); setYoutubeMeta(null);
    if (mode === "camera") cameraTrack("open");
  };

  return (
    <>
      <Modal title={title} open={modalState === "add"}>
        {!localPreviewUrl ? (
          <div className="flex flex-col items-center w-full">
            {videoSources && <VideoSourceTabs value={inputMode} onChange={selectSource} disabled={isUploading || probingYoutube} zh={zh}/>}
            {videoSources && cameraOpen && <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={recordAudio} disabled={isUploading} onChange={e=>setRecordAudio(e.target.checked)}/>{zh?'同时录制声音':'Record microphone audio'}</label>}
            {videoSources && cameraOpen && modalState === 'add' && <CameraVideoInput key={String(recordAudio)} zh={zh} maxSeconds={120} audio={recordAudio} onConfirm={handleCameraTake} onCancel={() => selectSource('file')} onEvent={cameraTrack} />}
            {!cameraOpen && <>
            {ui.allowUpload && (!videoSources || inputMode === "file") ? (
              <Upload
                acceptedKinds={ui.acceptedKinds}
                extractAudio={ui.audioOnly}
                onPreviewReady={(localUrl, file) => {
                  fileUploadEpoch = cameraEpoch.current;
                  setVideoId(null);
                  setVideoBlobUrl("");
                  setDurationSeconds(0);
                  setDuration("");
                  setLocalPreviewUrl(localUrl);
                  setUploadedFile(file);
                  setHasAudio(true);
                  setIsUploading(true);
                  setIsYoutubeUpload(false);
                }}
                onUploadError={() => {
                  if (fileUploadEpoch !== null && fileUploadEpoch !== cameraEpoch.current) return;
                  setIsUploading(false);
                  setLocalPreviewUrl(null);
                  setUploadedFile(null);
                  setVideoId(null);
                  setVideoBlobUrl("");
                  setDurationSeconds(0);
                  setDuration("");
                }}
                onUploaded={(id, blobUrl) => {
                  if (fileUploadEpoch !== cameraEpoch.current) return;
                  trackTaskStage("upload");
                  setVideoId(id);
                  setVideoBlobUrl(blobUrl);
                  setIsUploading(false);
                  setModalState("setting");
                }}
              />
            ) : null}

            {!videoSources && ui.allowUpload && ui.allowYoutube ? (
              <div className="flex items-center gap-3 w-full max-w-md my-6">
                <div className="flex-1 h-px bg-gray-300" />
                <span className="text-gray-500 text-sm font-medium">OR</span>
                <div className="flex-1 h-px bg-gray-300" />
              </div>
            ) : null}

            {ui.allowYoutube && (!videoSources || inputMode === "youtube") ? (
              <div className="w-full max-w-md">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="https://www.youtube.com/shorts/t84v79KXbFY"
                    value={youtubeUrl}
                    onChange={(e) => {
                      setYoutubeUrl(e.target.value);
                      // Any URL edit invalidates the previous cost preview.
                      if (youtubeMeta) setYoutubeMeta(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleYoutubeProbe();
                      }
                    }}
                    disabled={isUploading || probingYoutube}
                    className="flex-1 px-4 py-3 border-2 border-blue-400 rounded-lg text-sm focus:outline-none focus:border-blue-600 transition-colors disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    onClick={handleYoutubeProbe}
                    disabled={!youtubeUrl.trim() || isUploading || probingYoutube}
                    className="shrink-0 px-4 py-3 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {probingYoutube ? "Checking…" : "Check"}
                  </button>
                </div>

                {/* Upfront cost confirmation — parity with the uploaded-file
                    flow. The server saves the project before deciding whether credits are needed. */}
                {youtubeMeta ? (
                  <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                    <div className="flex gap-3">
                      {youtubeMeta.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={youtubeMeta.thumbnail}
                          alt=""
                          className="h-16 w-28 shrink-0 rounded object-cover bg-gray-200"
                        />
                      ) : null}
                      <div className="min-w-0 w-full md:pr-6">
                        <p className="truncate text-sm font-medium text-gray-800">
                          {youtubeMeta.title || "YouTube video"}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">Duration: {duration}</p>
                      </div>
                    </div>

                    {job_type === "asl_translation" && user ? (
                      <AslCreditQuote required={cost} available={remainingCredits} zh={zh} />
                    ) : <>
                    <p className="flex items-center mt-3 text-sm">
                      Credits Required:
                      <span className="text-[var(--p-blue)] ml-1 font-medium">{cost}</span>
                      <span className="ml-3 text-gray-500" suppressHydrationWarning>
                        (Available: {remainingCredits})
                      </span>
                    </p>
                    {cost > remainingCredits ? (
                      <p className="text-red-500 text-xs mt-1">
                        Not enough credits for this video.
                      </p>
                    ) : null}
                    </>}

                    <button
                      type="button"
                      onClick={handleYoutubeDownload}
                      disabled={isUploading}
                      className="mt-3 w-full px-4 py-2.5 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Continue
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
            </>}
          </div>
        ) : isUploading ? (
          <div className="flex flex-col items-center">
            <div className="w-full max-w-80 h-48 bg-[var(--c1)]/20 rounded-2xl overflow-hidden relative mt-5 mb-6">
              <video
                src={localPreviewUrl}
                className="w-full h-full object-contain opacity-50"
                onLoadedMetadata={getDuration}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40">
                <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin mb-3" />
                <p className="text-white font-medium text-sm">
                  {isYoutubeUpload ? "Downloading from YouTube..." : "Uploading video..."}
                </p>
                <p className="text-white/70 text-xs mt-1">Please wait while we process your file</p>
              </div>
              <div className="absolute w-full h-9 bottom-0 z-1 flex items-center justify-end pr-3 bg-[linear-gradient(0deg,rgba(var(--c1-rgb),0.3),rgba(var(--c1-rgb),0))] text-white">
                {duration}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal title={unifiedVideo ? (zh ? "创建视频任务" : "Create video task") : title} open={modalState === "setting"} wide={unifiedVideo}>
        <div data-testid="video-task-layout" onMouseLeave={clearTaskPreview} onBlur={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))clearTaskPreview();}} className={unifiedVideo ? "grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-0" : "flex flex-col items-center"}>
          <div className="min-w-0 w-full md:pr-6">
          {unifiedVideo && <fieldset disabled={isStarting} className="mb-4 w-full">
            <legend className="mb-3 text-sm font-semibold">{zh?'任务':'Task'}</legend>
            <div className="grid grid-cols-1 gap-2">{VIDEO_TASKS.map(task=>{const TaskIcon=TASK_ICONS[task.id];return <label key={task.id} onMouseEnter={()=>previewTask(task)} onFocus={()=>previewTask(task)} className={`group flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm transition-colors focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2 ${taskConfirmed&&task.job===job_type?'border-blue-600 bg-blue-50 text-blue-700':'border-neutral-300 hover:border-blue-400 hover:bg-blue-50'}`}><input type="radio" name="video-task" checked={taskConfirmed&&task.job===job_type} onChange={()=>chooseTask(task)}/><span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${taskConfirmed&&task.job===job_type?"bg-blue-100 text-blue-700":"bg-neutral-100 text-neutral-600 group-hover:bg-blue-100 group-hover:text-blue-700"}`}><TaskIcon size={20}/></span><span>{zh?task.zh:task.en}<small className="mt-1 block text-xs leading-relaxed text-neutral-600">{zh?task.descriptionZh:task.descriptionEn}</small></span></label>;})}</div>
            <p className="mt-2 text-xs text-neutral-500">{zh?'切换任务无需重新上传。':'Switch tasks without uploading again.'}</p>
            <button type="button" className="mt-2 text-xs text-blue-600" onClick={()=>{setVideoId(null);setVideoBlobUrl('');setUploadedFile(null);setLocalPreviewUrl(null);setDurationSeconds(0);setHasAudio(true);setInputSign('ase');try{sessionStorage.removeItem(MATERIAL_KEY);}catch{}setModalState('add');}}>{zh?'更换视频':'Replace video'}</button>
          </fieldset>}
          <div className="w-full aspect-video bg-[var(--c1)]/20 rounded-2xl overflow-hidden relative mt-5 mb-6">
            {localPreviewUrl ? (
              <video
                src={localPreviewUrl}
                className="w-full h-full object-contain"
                onLoadedMetadata={getDuration}
                controls
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm text-gray-400">
                {materialTask ? (zh ? "视频已上传，预览暂不可用" : "Video uploaded. Preview unavailable.") : "Loading..."}
              </div>
            )}
            <div className="absolute w-full h-9 bottom-0 z-1 flex items-center justify-end pr-3 bg-[linear-gradient(0deg,rgba(var(--c1-rgb),0.3),rgba(var(--c1-rgb),0))] text-white">
              {duration}
            </div>
          </div>

          </div>
          <section aria-label={zh?"任务配置":"Task configuration"} className="min-w-0 w-full text-sm md:border-l md:border-neutral-200 md:pl-6">
          {unifiedVideo && <h4 className="mb-4 text-sm font-semibold">{zh?"任务配置":"Task configuration"}</h4>}
          {hoveredTask&&<VideoTaskConfigPreview task={hoveredTask} seconds={durationSeconds} zh={zh} onSelect={()=>chooseTask(hoveredTask)}/>}
          <div hidden={!!hoveredTask}>
          {!taskConfirmed && <div role="status" className="flex min-h-48 items-center justify-center rounded-xl bg-neutral-50 p-6 text-sm text-neutral-600">{zh?"选择左侧任务后，在这里设置语言和输出方式。":"Choose a task on the left to configure languages and output."}</div>}
          <div style={{display:taskConfirmed?undefined:"none"}} className="flex flex-col items-center gap-4.5 w-full">
            {ui.allowRequireTranslationToggle ? (
              <Options
                label="Require Translation"
                options={["Yes", "No"]}
                value={requireTranslation}
                onChange={(value) => {
                  setRequireTranslation(value as "Yes" | "No");
                  if (value === "No") setShowMissingTargetWarning(false);
                }}
              />
            ) : null}

            {speechWithoutAudio && <p role="alert" className="text-sm text-amber-800">{zh?'这段录制没有声音。请重新录制声音或更换文件；仍可选择手语任务。':'This recording has no audio. Record with audio or replace the file; signing tasks remain available.'}</p>}
            {(ui.showSourceLang || ui.showTargetLang) ? (
              <>
                <div className="grid grid-cols-1 gap-3 w-full sm:grid-cols-2">
                  {job_type === 'asl_translation' && <label className="text-xs">{zh?'输入手语':'Input sign language'}<select aria-label={zh?'输入手语':'Input sign language'} className="mt-2 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm" value={inputSign} onChange={e=>setInputSign(e.target.value)}><option value="ase">{zh?'美国手语（ASL）':'American Sign Language (ASL)'}</option><option value="other">{zh?'其他手语':'Other sign language'}</option><option value="unknown">{zh?'不确定':'Not sure'}</option></select></label>}

                  {ui.showSourceLang ? (
                    <div className="flex-1 relative" ref={sourceRef}>
                      <div
                        className="cursor-pointer w-full border border-gray-300 rounded-md px-4 py-2 bg-white hover:border-blue-400 text-sm text-gray-800"
                        onClick={() => setIsSourceOpen(!isSourceOpen)}
                      >
                        <label className="block text-xs text-gray-500 mb-1">Source Language</label>
                        <p>{source}</p>
                      </div>
                      {isSourceOpen && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-md max-h-52 overflow-y-auto text-sm">
                          <div
                            className="px-4 py-2 hover:bg-blue-50 cursor-pointer"
                            onClick={() => {
                              setSource("Auto Detect");
                              setIsSourceOpen(false);
                            }}
                          >
                            Auto Detect
                          </div>
                          {languages.map((lang) => (
                            <div
                              key={lang.code}
                              className="px-4 py-2 hover:bg-blue-50 cursor-pointer"
                              onClick={() => {
                                setSource(lang.name);
                                setIsSourceOpen(false);
                              }}
                            >
                              {lang.name}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : null}

                  {ui.showTargetLang && requiresTargetLang() ? (
                    <div className="flex-1 relative" ref={targetRef}>
                      <div
                        className="cursor-pointer w-full border border-gray-300 rounded-md px-4 py-2 bg-white hover:border-blue-400 text-sm text-gray-800"
                        onClick={() => setIsTargetOpen(!isTargetOpen)}
                      >
                        <label className="block text-xs text-gray-500 mb-1">Translate To</label>
                        <p>{transto}</p>
                      </div>
                      {isTargetOpen && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-md max-h-52 overflow-y-auto text-sm">
                          {languages.map((lang) => (
                            <div
                              key={lang.code}
                              className="px-4 py-2 hover:bg-blue-50 cursor-pointer"
                              onClick={() => {
                                setTransto(lang.name);
                                setShowMissingTargetWarning(false);
                                setIsTargetOpen(false);
                              }}
                            >
                              {lang.name}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>

                {showMissingTargetWarning ? (
                  <p className="text-red-500 text-sm mt-1 -mb-3">
                    Please select a target language before proceeding.
                  </p>
                ) : null}
              </>
            ) : null}

            {job_type === "asl_translation" && <div className="w-full text-xs text-neutral-600">{['other','unknown'].includes(inputSign)&&<p role="alert" className="mb-2 text-amber-800">{zh?'当前仅支持 ASL，请修改输入手语或切换任务。':'Only ASL is supported. Change the input language or task.'}</p>}<p>{zh?'实验性 AI 翻译，请对照原视频复核。':'Experimental AI translation. Review against the source video.'}</p></div>}
            {job_type === "asl_translation" && (
              <fieldset disabled={isStarting} className="w-full">
                <Options label={zh ? "AI 配音" : "AI voiceover"} options={["None", "Female", "Male"]} value={aslVoiceover} onChange={value => {
                  setAslVoiceover(value);
                  trackAction({ contentId: `asl-video-translator::voiceover:${value.toLowerCase()}`, contentType: 'menu_link' }, 'click');
                }} />
              </fieldset>
            )}
            {ui.allowVoiceover ? (
              <Options label="Voiceover" options={["Yes", "No"]} value={voiceover} onChange={setVoiceover} />
            ) : null}

            {ui.allowSubtitles && job_type !== "asl_translation" && (job_type !== "subtitle_only" || requireTranslation === "Yes") ? (
              <Options
                label="Subtitles"
                options={ui.subtitleOptions}
                value={subtitle}
                onChange={(v) => setSubtitle(v as any)}
              />
            ) : null}
          </div>

          <div hidden={!taskConfirmed} className="[&>button]:w-full [&>button]:justify-center [&>button]:px-4 [&>button]:py-3 [&>button]:text-sm [&>button]:font-semibold">
          {durationSeconds <= 0 && <p role="status" className="mt-4 text-sm text-gray-600">{zh ? "正在读取视频时长，确认积分后即可提交。若一直未读出，请重新上传。" : "Reading media duration before quoting. If it does not load, please upload again."}</p>}
          {job_type === "asl_translation" && durationSeconds > 0 && user && (
            <AslCreditQuote required={cost} available={remainingCredits} zh={zh} />
          )}
          {unifiedVideo ? <div className="mt-5 mb-3 space-y-2 text-xs text-neutral-600" aria-live="polite">
            {durationSeconds > 0 && <p>{duration} {zh?'视频':'video'} · {cost === 0 ? (zh?'无需积分':'No credits required') : (zh?`按 ${billedMinutes} 分钟计费`:`${billedMinutes} billed minute${billedMinutes===1?'':'s'}`)}</p>}
            <details><summary className="cursor-pointer text-blue-600">{zh?'计费规则':'Pricing details'}</summary><p className="mt-2">{job_type === 'asl_translation' ? (zh?`无配音 ${ui.ratePerMinute} 积分/分钟；AI 配音 ${ui.ratePerMinute + ASL_VOICEOVER_CREDITS_PER_MINUTE} 积分/分钟。`:`Captions: ${ui.ratePerMinute} credits/min. With AI voiceover: ${ui.ratePerMinute + ASL_VOICEOVER_CREDITS_PER_MINUTE} credits/min.`) : (zh?`${ui.ratePerMinute} 积分/分钟。`:`${ui.ratePerMinute} credits/min.`)} {ui.freeSecondsPerVideo ? (zh?`每个视频前 ${ui.freeSecondsPerVideo/60} 分钟免费，超出部分向上取整到整分钟。`:`The first ${ui.freeSecondsPerVideo/60} minutes of each video are free; the excess rounds up to whole minutes.`) : (zh?'视频时长向上取整到整分钟。':'Video duration rounds up to whole minutes.')}</p></details>
            {job_type !== 'asl_translation' && <p suppressHydrationWarning>{zh?'可用积分：':'Available: '}{remainingCredits}{zh?'':' credits'}</p>}
          </div> : job_type === "asl_translation" ? null : <p className="flex items-center mt-6.5 mb-2">Credits Required: <span className="text-[var(--p-blue)] ml-1">{cost}</span><span className="ml-3 text-sm text-gray-500" suppressHydrationWarning>(Available: {remainingCredits})</span></p>}

          <BtnP onClick={handleStart} disabled={!taskConfirmed || isStarting || isUploading || durationSeconds <= 0 || speechWithoutAudio || (job_type === "asl_translation" && inputSign !== "ase")} className={isStarting ? "cursor-not-allowed opacity-70" : ""}>
            {isStarting ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Starting...
              </span>
            ) : (
              job_type === "asl_translation" && user && cost > remainingCredits
                ? (zh ? "保存项目并确认补款" : "Save & review top-up")
                : unifiedVideo ? <span>{`${submitLabel} · ${durationSeconds > 0 ? cost : "…"} ${zh?"积分":"credits"}`}</span> : ui.ctaLabel
            )}
          </BtnP>
          </div>
          </div>
          </section>
        </div>
      </Modal>
    </>
  );
}

export default function CreateNewModal() {
  const [modalState]=useAtom(modalAtom);
  const experiment=useVideoTaskExperiment();
  useEffect(()=>{
    if(!experiment.ready)return;
    if(modalState==='add')experiment.expose('tool');
    if (modalState === 'setting' && experiment.assignment.eligible) {
      trackVideoTaskEvent('settings', experiment.assignment.variant);
    }
  },[modalState,experiment.ready]);
  if(!experiment.ready)return null;
  return experiment.assignment.variant==='treatment'?<CreateNewModalV2/>:<LegacyCreateNewModal/>;
}
