"use client";
import { directTemplateAttribution } from "@/lib/journey";
import { trackTaskStage } from "./taskTracking";

import { navigateToAwaitingCredits } from "@/lib/awaitingCredits";


import { useEffect, useRef, useState } from "react";
import { useAtom } from "jotai";
import { useTranslations } from "next-intl";

import { nanoGenerateService } from "@/services/nanoGenerate";
import {
  NanoGenerationError,
  pollNanoResult,
} from "@/services/pollNanoResult";
import { buildExampleId } from "@/lib/nano_pure";
import {
  findDuplicate,
  type DuplicateMatch,
  type ExistingExampleRef,
} from "@/lib/editDistance";
import { useTracking, type TrackingTarget } from "@/services/useTracking";
import {
  userAtom,
  drawerAtom,
  modalAtom,
  topUpContextAtom,
} from "@/app/atoms/atoms";
import { IMAGE_GENERATION_CREDITS } from "@/lib/pricing";
import { trackGenerationStage } from "@/services/generationFunnel";
import { trackFirstGeneration } from "@/services/funnelEvents";

/** The client-side affordability check. Must equal what the backend actually
 *  charges: this file declared its own `= 10` from the 10-credit era and was
 *  missed when generation was cut to 5 on 2026-08-16, so from then until
 *  2026-08-30 anyone holding 5-9 credits was told they could not afford a
 *  generation they could afford — i.e. the last image of the then-50-credit signup
 *  grant was refused, to the cohort closest to converting. This is a fast path
 *  only; the backend pre-flight is the real gate. */
const CREDITS_COST = IMAGE_GENERATION_CREDITS;

// Mark an error as carrying a clean, user-facing message (e.g. the backend's
// CONTENT_BLOCKED reason) so the catch surfaces it verbatim instead of the
// generic fallback. Network/unknown errors stay unmarked → generic message.
function userError(message: string): Error {
  return new NanoGenerationError(message);
}

type Options = {
  onConfirmed?: () => void;
  templateId: string;
  params: Record<string, string>;
  existingExamples?: ExistingExampleRef[];
  tracking: TrackingTarget;
  onSuccess: (
    signedUrl: string,
    exampleId: string,
    meta?: { projectId?: string; watermarked?: boolean },
  ) => void;
  // image-to-image: blob_url of the uploaded reference image. Required for
  // templates with requires_image_upload — the caller gates Generate on it
  // and passes it through here so it lands in the generate request.
  referenceImageUrl?: string;
  /** Called instead of generating when an existing image already matches.
   *
   *  The duplicate check has always BLOCKED the redundant generation — the
   *  credits were never spent — but all the user got was a sentence and a link to
   *  another page. Seeing the alternative therefore cost a navigation, while
   *  "generate anyway" was one click, so the cheap path was the harder one. A
   *  surface that implements this can render the match in place instead.
   *
   *  Only fired when the matched example carried an `imageUrl`; the warning is
   *  still set either way, so surfaces that do not implement this are unchanged. */
  onReusedExisting?: (imageUrl: string, match: DuplicateMatch) => void;
};

export function useDirectGenerate({
  templateId,
  params,
  existingExamples = [],
  tracking,
  onSuccess,
  referenceImageUrl,
  onReusedExisting,
  onConfirmed,
}: Options) {
  const [user] = useAtom(userAtom);
  const [, setDrawerState] = useAtom(drawerAtom);
  const [, setModal] = useAtom(modalAtom);
  const [, setTopUpContext] = useAtom(topUpContextAtom);
  const { trackAction, track } = useTracking();
  const t = useTranslations("actionButtons");

  const [isGenerating, setIsGenerating] = useState(false);
  const isGeneratingRef = useRef(false);
  const [duplicateWarning, setDuplicateWarning] = useState<DuplicateMatch | null>(null);
  const bypassRef = useRef(false);
  // Tracks the exId of the most recent successful generation so a follow-up
  // click with identical params surfaces the duplicate warning instead of
  // silently re-firing the same generate request. existingExamples (the prop)
  // is not refreshed after onSuccess, so without this guard `findDuplicate`
  // misses the just-generated example and the second click goes through.
  const lastGeneratedExIdRef = useRef<string | null>(null);

  // Auto-resume after signin. When an anonymous user clicks Generate,
  // we set pendingGenerateRef + open the signin drawer. When the user
  // finishes signing in (userAtom transitions null → truthy), the
  // useEffect below fires generate() automatically — so the user does
  // not have to click Generate a second time after the drawer closes.
  //
  // Audit 2026-06-04 (engagement funnel deep-dive): blog-landing
  // conversion was 1.5% vs template-direct 14.6%. Root cause was
  // useDirectGenerate's hard bail at !user, which sent anonymous
  // blog-referred traffic into the signin drawer and never resumed —
  // the user had to remember to click Generate again post-signin
  // (most did not). This closes the cliff.
  const pendingGenerateRef = useRef(false);

  const generate = async (resuming = false) => {
    if (isGeneratingRef.current) return;
    isGeneratingRef.current = true;
    trackGenerationStage(resuming ? "auth_resumed" : "attempt", tracking.contentId);
    if (!user) {
      // Anonymous → queue the action, open signin drawer, release the
      // re-entry guard so the post-signin auto-resume can call generate
      // again cleanly. Without releasing the ref, the post-signin call
      // would silently no-op at the top of this function.
      pendingGenerateRef.current = true;
      trackGenerationStage("auth_required", tracking.contentId);
      isGeneratingRef.current = false;
      // auth-modal tracking — mirrors services/useRequireAuth.ts. Funnel
      // pull 2026-06-17 surfaced 0 auth-modal events because this hot
      // path (the Generate flow) bypassed useRequireAuth. Reason
      // 'generate-attempt' so we can split friction by verb.
      track({ contentId: "auth-modal:generate-attempt", contentType: "topic_capsule", actionType: "click" });
      setDrawerState("signin");
      return;
    }

    const credits =
      ((user as any)?.non_expiring_credits ?? 0) +
      ((user as any)?.expiring_credits ?? 0);
      // Paywall. This used to be a bare `alert()` with no way to pay from it —
      // on the surfaces that carry almost all generation traffic, including the
      // one route our only paying customer converted through. Open the top-up
      // modal with the blocked job attached, and emit the event that makes the
      // hit countable: until 2026-08-30 "50 users reached the paywall" was
      // inferred from balances, never observed.
    if (credits < CREDITS_COST) {
      trackGenerationStage("credits_required", tracking.contentId);
      track({
        contentId: `paywall:nano-template-generate`,
        contentType: "topic_capsule",
        actionType: "click",
      });
      setTopUpContext({
        required: CREDITS_COST,
        available: credits,
        jobLabel: t("jobLabelImage"),
        surface: "nano-template-generate",
      });
      setModal("topup");
      isGeneratingRef.current = false;
      return;
    }

    const exId = buildExampleId(templateId, params);

    if (!bypassRef.current) {
      const dup = findDuplicate(templateId, params, existingExamples);
      if (dup) {
        setDuplicateWarning(dup);
        trackGenerationStage("duplicate", tracking.contentId);
        // Hand the existing image straight to the surface so it lands in the
        // result panel. No generate request is made either way; this only
        // decides whether the user can SEE what they already have.
        if (dup.imageUrl && onReusedExisting) {
          onReusedExisting(dup.imageUrl, dup);
          trackGenerationStage("reused", tracking.contentId);
        }
        isGeneratingRef.current = false;
        return;
      }
      // Self-duplicate: the user just generated this exact exId. Without this
      // guard, a second click after success re-fires the same generate request
      // (existingExamples isn't refreshed inside this hook), which is the path
      // behind "users click twice and get the same image generated twice."
      if (lastGeneratedExIdRef.current === exId) {
        setDuplicateWarning({ exampleId: exId, score: 1 });
        trackGenerationStage("duplicate", tracking.contentId);
        isGeneratingRef.current = false;
        return;
      }
    }
    bypassRef.current = false;
    setDuplicateWarning(null);

    if (onConfirmed) {
      isGeneratingRef.current = false;
      onConfirmed();
      return;
    }
    try {
      setIsGenerating(true);
      isGeneratingRef.current = true;
      trackAction(tracking, "generate");
      trackTaskStage("attempt");
      trackGenerationStage("request", tracking.contentId);
      const res = await nanoGenerateService.generate({
        attribution: directTemplateAttribution(),
        template_id: templateId,
        params,
        example_id: exId,
        ...(referenceImageUrl ? { reference_image_url: referenceImageUrl } : {}),
      });
      if (!res?.success) throw userError(res?.message || "Generation failed");

      trackTaskStage("accepted");
      // Legacy synchronous backend returned signed_url directly; the async
      // backend returns a project_id we poll until the render completes.
      let imageUrl = res.signed_url;
      let watermarked = false;
      if (!imageUrl) {
        if (!res.project_id) throw userError(res?.message || "Generation failed");
        imageUrl = await pollNanoResult(res.project_id, {
          onComplete: (s) => {
            watermarked = Boolean(s.result_watermarked);
          },
        });
      }
      lastGeneratedExIdRef.current = exId;
      trackGenerationStage("success", tracking.contentId);
      trackFirstGeneration("nano-template");
      trackTaskStage("success");
      onSuccess(imageUrl, exId, { projectId: res.project_id, watermarked });
    } catch (err) {
      trackTaskStage("error");
      if (navigateToAwaitingCredits(err)) {
        trackGenerationStage("credits_required", tracking.contentId);
        return;
      }
      trackGenerationStage("failure", tracking.contentId);
      // Surface clean user-facing messages (content-blocked, timeout, etc.);
      // fall back to the generic alert for network/unknown errors.
      const e = err as (Error & { userFacing?: boolean }) | undefined;
      alert(e?.userFacing && e.message ? e.message : t("generateFailed"));
    } finally {
      setIsGenerating(false);
      isGeneratingRef.current = false;
    }
  };

  const dismissAndGenerate = () => {
    bypassRef.current = true;
    generate();
  };

  const clearWarning = () => setDuplicateWarning(null);

  // Auto-resume after signin. Fires once when the user transitions from
  // null → truthy AND a generate was queued. The closure here captures
  // the latest `generate` on each re-render (which is itself the latest
  // closure over user/params/etc.), so the resumed call sees the freshly-
  // authenticated user and current form params.
  useEffect(() => {
    if (user && pendingGenerateRef.current) {
      pendingGenerateRef.current = false;
      generate(true);
    }
    // generate is intentionally omitted from deps — it changes on every
    // render via closure capture, and we only want to fire when `user`
    // transitions. The function we call is fresh by virtue of being
    // looked up at fire-time inside the effect body.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return { generate: () => generate(), dismissAndGenerate, isGenerating, duplicateWarning, clearWarning };
}
