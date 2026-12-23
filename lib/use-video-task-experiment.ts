"use client";

import { useEffect, useState } from "react";
import { useAtomValue } from "jotai";
import { userAtom } from "@/app/atoms/atoms";
import { trackEvent } from "@/services/useTracking";
import { assignVideoTask, VIDEO_TASK_EXPERIMENT, type VideoTaskArm } from "./video-task-experiment";

type VideoTaskStage = "exposure" | "settings" | "attempt" | "error" | "created" | "material";

export function trackVideoTaskEvent(stage: VideoTaskStage, variant: VideoTaskArm, detail?: string) {
  const prefix = `${VIDEO_TASK_EXPERIMENT}:${stage}:${variant}`;
  // The tracking API reserves event_metadata for validated journey events.
  trackEvent({
    contentId: detail ? `${prefix}:${detail}` : prefix,
    contentType: "menu_link",
    actionType: stage === "created" ? "generate" : stage === "material" || stage === "attempt" ? "click" : "view",
  });
}

export function useVideoTaskExperiment() {
  const user = useAtomValue(userAtom);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const assignment = assignVideoTask(ready ? user?.user_id : null);

  return {
    ready,
    assignment,
    expose(surface: string) {
      if (assignment.eligible) {
        trackVideoTaskEvent("exposure", assignment.variant, `${surface}:${assignment.percent}`);
      }
    },
  };
}
