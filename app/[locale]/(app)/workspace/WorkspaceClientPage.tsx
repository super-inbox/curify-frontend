"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "@/i18n/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { useAtom } from "jotai";
import { modalAtom, jobTypeAtom, userAtom, drawerAtom, clientMountedAtom } from "@/app/atoms/atoms";
import CreateNewModal from "../..//(static)/tools/CreateNewModal";
import { Project } from "@/types/projects";
import { EllipsisHorizontalIcon } from "@heroicons/react/24/solid";
import DeleteConfirmationDialog from "../../_componentForPage/DeleteConfirmationDialog";
import { formatDuration } from "@/lib/format_utils";
import { projectService } from "@/services/projects";
import { authService } from "@/services/auth";
import GalleryGrid from "../../_componentForPage/GalleryGrid";
import CdnImage from "@/app/[locale]/_components/CdnImage";
import { CDN_BASE } from "@/lib/constants";
import { resolveNanoIds, type ResolvedCard } from "./actions";

import { isAwaitingCredits } from "@/lib/awaitingCredits";
import { useTranslations } from "next-intl";

import PinterestConnector from "@/components/workspace/PinterestConnector";
import { useTracking } from "@/services/useTracking";

type Tab = "videos" | "images" | "pinterest" | "saved";

function ImageCard({ card, locale }: { card: ResolvedCard; locale: string }) {
  return (
    <Link
      href={`/${locale}/nano-template/${card.slug}/example/${encodeURIComponent(card.id)}`}
      className="group block overflow-hidden rounded-xl border border-neutral-100 bg-white shadow-sm hover:shadow-md transition"
    >
      <div className="relative aspect-square bg-neutral-100">
        <CdnImage
          src={card.preview_image_url || card.image_url}
          alt={card.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </div>
      <div className="px-3 py-2">
        <p className="truncate text-xs font-medium text-neutral-700">{card.title}</p>
      </div>
    </Link>
  );
}

function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3 text-center text-neutral-400">
      <span className="text-4xl">{icon}</span>
      <p className="text-sm">{text}</p>
    </div>
  );
}

export default function WorkspaceClient({ locale }: { locale: string }) {
  const [user, setUser] = useAtom(userAtom);
  const [, setDrawerState] = useAtom(drawerAtom);
  const [, setModalState] = useAtom(modalAtom);
  const [, setJobType] = useAtom(jobTypeAtom);
  const [clientMounted] = useAtom(clientMountedAtom);

  const [tab, setTab] = useState<Tab>("videos");
  const [projects, setProjects] = useState<Project[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const router = useRouter();
  const { track } = useTracking();
  const waitingT = useTranslations("awaitingCredits");

  const savedIds: string[] = (user as any)?.saved_content_ids ?? [];
  const copiedIds: string[] = (user as any)?.copied_content_ids ?? [];
  // Merge saved + copied, deduped, saved items first.
  // Stable key for the effect dep so we don't refetch on every render.
  const mergedIdsKey = [...new Set([...savedIds, ...copiedIds])].join("|");

  const [savedCards, setSavedCards] = useState<ResolvedCard[]>([]);
  useEffect(() => {
    const ids = mergedIdsKey ? mergedIdsKey.split("|") : [];
    if (ids.length === 0) {
      setSavedCards([]);
      return;
    }
    let cancelled = false;
    resolveNanoIds(ids, locale).then((cards) => {
      if (!cancelled) setSavedCards(cards);
    });
    return () => {
      cancelled = true;
    };
  }, [mergedIdsKey, locale]);

  const refreshProjects = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const profile = await authService.getProfile();
      setUser(profile);
      setProjects(Array.isArray(profile?.projects) ? profile.projects : []);
      console.log("[Workspace] user profile:", profile);
    } catch {
      setProjects([]);
    } finally {
      setIsRefreshing(false);
    }
  }, [setUser]);

  const workspaceUserId = user?.user_id;
  useEffect(() => {
    if (clientMounted && workspaceUserId) refreshProjects();
    // Depend on identity, not the profile object refreshed by setUser.
  }, [clientMounted, workspaceUserId, refreshProjects]);

  if (!clientMounted) {
    return (
      <div className="max-w-7xl mx-auto px-4 pt-16 pb-10 sm:px-6 lg:pt-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-gray-200 rounded" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="rounded-xl overflow-hidden bg-neutral-100 aspect-square" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-6 pt-28 py-10">
        <div className="flex flex-col items-center justify-center py-20 gap-5 text-center">
          <div className="text-5xl">🗂️</div>
          <h2 className="text-2xl font-bold text-neutral-900">Sign in to access your workspace</h2>
          <p className="text-neutral-500 max-w-md">
            Your videos, images, saved templates, and creative inspiration — all in one place.
          </p>
          <button
            onClick={() => setDrawerState("signin")}
            className="mt-2 px-8 py-3 rounded-xl bg-gradient-to-r from-[#5a50e5] to-[#7f76ff] text-white font-semibold hover:opacity-90 transition shadow-lg"
          >
            Sign in
          </button>
        </div>
        <h2 className="text-2xl font-bold mt-4 mb-4">Gallery</h2>
        <GalleryGrid />
      </div>
    );
  }

  // Both nano image-gen job types render as images here. Gallery-prompt remixes
  // generate via the freeform pipeline (NANO_FREEFORM_GENERATION); template
  // reproductions use NANO_TEMPLATE_GENERATION. The backend serializes
  // image_path/preview_image_path for both (response_helpers.is_image_gen), so
  // both belong in the Images section — previously freeform gens were silently
  // dropped from the workspace.
  const IMAGE_JOB_TYPES = ["nano_template_generation", "nano_freeform_generation"];
  const isImageProject = (p: Project) => IMAGE_JOB_TYPES.includes(String(p.job_settings.job_type)) || Boolean(p.image_path || p.preview_image_path);
  const psdProjects = projects.filter(p => String(p.job_settings.job_type) === "image_to_psd");
  const videoProjects = projects.filter(
    (p) => !isImageProject(p) && String(p.job_settings.job_type) !== "image_to_psd"
  );
  const imageProjects = projects.filter(
    (p) => isImageProject(p) && String(p.job_settings.job_type) !== "image_to_psd"
  );

  const TABS: { id: Tab; label: string; count?: number }[] = [
    { id: "videos", label: "Videos", count: videoProjects.length },
    { id: "images", label: "Images", count: imageProjects.length + psdProjects.length },
    { id: "pinterest", label: "Pinterest" },
    { id: "saved", label: "Saved", count: savedCards.length },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 pt-16 pb-10 sm:px-6 lg:pt-6">
      <h2 className="text-2xl font-bold mb-6">My Workspace</h2>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-neutral-200 mb-6" role="tablist" aria-label="Workspace media">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            tabIndex={tab === t.id ? 0 : -1}
            onKeyDown={event => {
              const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
              if (!keys.includes(event.key)) return;
              event.preventDefault();
              const index = TABS.findIndex(item => item.id === t.id);
              const next = event.key === "Home" ? 0 : event.key === "End" ? TABS.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
              document.getElementById(`workspace-tab-${TABS[next].id}`)?.click();
              document.getElementById(`workspace-tab-${TABS[next].id}`)?.focus();
            }}
            aria-controls="workspace-tab-content"
            id={`workspace-tab-${t.id}`}
            onClick={() => {
              setTab(t.id);
              setOpenMenuId(null);
              track({contentId: `workspace:tab:${t.id}`, contentType: "menu_link", actionType: "click"});
            }}
            className={`shrink-0 px-4 py-2 text-sm font-semibold rounded-t-lg transition-colors ${
              tab === t.id
                ? "border-b-2 border-purple-600 text-purple-700"
                : "text-neutral-500 hover:text-neutral-800"
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="ml-1.5 rounded-full bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-500">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div id="workspace-tab-content" role="tabpanel" aria-labelledby={`workspace-tab-${tab}`}>
      {tab === "pinterest" && <PinterestConnector onSignal={event => track({contentId:`workspace:pinterest:${event}`,contentType:"menu_link",actionType: event === "interest" ? "favorite" : "click"})} />}
      {(tab === "videos" || tab === "images") && (
        <>
          {isRefreshing && (
            <div className="mb-4 inline-block bg-gray-100 text-gray-700 text-sm px-3 py-1 rounded-full">
              Refreshing...
            </div>
          )}

          {tab === "images" && psdProjects.length > 0 && <section className="mb-8">
            <h3 className="mb-3 text-sm font-semibold text-neutral-500">Layered PSD exports</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              {psdProjects.map(project => <button key={project.project_id} type="button"
                onClick={() => router.push(`/tools/image-to-psd?project=${encodeURIComponent(project.project_id)}`)}
                className="rounded-xl border border-neutral-200 bg-white p-4 text-left hover:shadow-md">
                <p className="font-semibold">{project.project_name}</p>
                <p className="mt-2 text-sm text-neutral-500">{formatStatus(project.status)}</p>
              </button>)}
            </div>
          </section>}

          {/* Image projects */}
          {tab === "images" && imageProjects.length > 0 && (
            <section className="mb-8">
              <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-3">Images</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {imageProjects.map((project) => {
                  const previewSrc = project.preview_image_path
                    ? `${CDN_BASE}/${project.preview_image_path}`
                    : project.image_path
                    ? `${CDN_BASE}/${project.image_path}`
                    : null;
                  return (
                    <div
                      key={project.project_id}
                      onClick={() => router.push(project.status === "COMPLETED" ? `/image-project/${project.project_id}` : `/magic/${project.project_id}`)}
                      className="group relative overflow-hidden rounded-xl border border-neutral-100 bg-white shadow-sm cursor-pointer hover:shadow-md transition"
                    >
                      <div className="relative aspect-square bg-neutral-100">
                        {previewSrc ? (
                          <CdnImage
                            src={previewSrc}
                            alt={project.project_name}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-neutral-300 text-xs">
                            No preview
                          </div>
                        )}
                      </div>
                      <div className="px-3 py-2">
                        <p className="truncate text-xs font-medium text-neutral-700">{project.project_name}</p>
                        {isAwaitingCredits(project) && <p className="text-xs text-amber-700">{waitingT("title")}</p>}
                        <p className="text-[11px] text-neutral-400">
                          {format(new Date(project.created_at), "yyyy/MM/dd")}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Video projects */}
          {tab === "videos" && videoProjects.length > 0 && (
            <section>
              {imageProjects.length > 0 && (
                <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide mb-3">Videos</h3>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                {videoProjects.map((project) => {
                  const duration = formatDuration(project.video_duration_seconds);
                  const createdAt = format(new Date(project.created_at), "yyyy/MM/dd hh:mm a");
                  return (
                    <div
                      key={project.project_id}
                      onClick={() => {
                        if (openMenuId) return;
                        if (project.status === "COMPLETED") {
                          router.push(`/project_details/${project.project_id}`);
                        } else {
                          router.push(`/magic/${project.project_id}`);
                        }
                      }}
                      className="relative border border-gray-200 rounded-xl overflow-visible shadow-sm bg-white cursor-pointer hover:shadow-md transition"
                    >
                      <div className="relative w-full aspect-video bg-gray-100">
                        <CdnImage
                          src={project.thumbnail_signed_url || "/mock-thumbnail.jpg"}
                          alt={project.project_name}
                          fill
                          className="object-cover"
                        />
                        <div className="absolute bottom-1 left-1 bg-black/70 text-white text-[11px] px-1.5 py-0.5 rounded">
                          {project.job_settings.target_language?.toUpperCase() ?? ""} · {isAwaitingCredits(project) ? waitingT("title") : formatStatus(project.status)}
                        </div>
                        <div className="absolute bottom-1 right-1 bg-black/70 text-white text-[11px] px-1.5 py-0.5 rounded">
                          {duration}
                        </div>
                      </div>
                      <div className="p-3 relative z-10">
                        <p className="font-semibold text-[15px] truncate">{project.project_name}</p>
                        <p className="text-sm text-gray-500">{createdAt}</p>
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(openMenuId === project.project_id ? null : project.project_id);
                          }}
                          className="absolute bottom-2 right-2 z-50"
                        >
                          <EllipsisHorizontalIcon className="h-5 w-5 text-gray-400 hover:text-gray-700 cursor-pointer" />
                          {openMenuId === project.project_id && (
                            <div className="absolute right-0 mt-2 bg-white border rounded-md shadow-md z-[9999] text-sm">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setProjectToDelete(project);
                                  setIsDeleteDialogOpen(true);
                                  setOpenMenuId(null);
                                }}
                                className="block w-full text-left px-4 py-2 hover:bg-red-50 text-red-600"
                                type="button"
                              >
                                Delete project
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {!isRefreshing && (tab === "videos" ? videoProjects.length === 0 : imageProjects.length + psdProjects.length === 0) && (
            <EmptyState icon="📂" text={tab === "videos" ? "No video projects yet. Create your first video to get started." : "No image projects yet. Create your first image to get started."} />
          )}
        </>
      )}

      {/* Saved Tab (saved + copied merged) */}
      {tab === "saved" && (
        <>
          {savedCards.length === 0 ? (
            <EmptyState icon="🔖" text="No saved or copied items yet. Browse templates and tap Save to collect ones you like." />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {savedCards.map((card) => (
                <ImageCard key={card.id} card={card} locale={locale} />
              ))}
            </div>
          )}
        </>
      )}

      </div>
      <CreateNewModal />

      {projectToDelete && (
        <DeleteConfirmationDialog
          isOpen={isDeleteDialogOpen}
          onClose={() => {
            setIsDeleteDialogOpen(false);
            setProjectToDelete(null);
          }}
          projectId={projectToDelete.project_id}
        />
      )}
    </div>
  );
}

function formatStatus(status: string): string {
  return status.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
