import { expect, it, vi } from "vitest";
import { trackEvent } from "@/services/useTracking";
import { trackVideoTaskEvent } from "../use-video-task-experiment";

vi.mock("@/services/useTracking", () => ({ trackEvent: vi.fn() }));

it("sends experiment events without the journey metadata field", () => {
  trackVideoTaskEvent("exposure", "control", "homepage:75");
  trackVideoTaskEvent("material", "treatment", "sidebar:camera:upload-success");
  trackVideoTaskEvent("settings", "treatment");
  trackVideoTaskEvent("created", "treatment", "project-123");

  expect(vi.mocked(trackEvent).mock.calls.map(([event]) => event)).toEqual([
    { contentId: "video-task-ui-v1:exposure:control:homepage:75", contentType: "menu_link", actionType: "view" },
    { contentId: "video-task-ui-v1:material:treatment:sidebar:camera:upload-success", contentType: "menu_link", actionType: "click" },
    { contentId: "video-task-ui-v1:settings:treatment", contentType: "menu_link", actionType: "view" },
    { contentId: "video-task-ui-v1:created:treatment:project-123", contentType: "menu_link", actionType: "generate" },
  ]);
});
