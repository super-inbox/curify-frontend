import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Provider } from "jotai";
import { ApiError } from "@/services/api";
import { MATERIAL_KEY } from "@/lib/material-video";
import { CreateNewModalV2 } from "@/app/[locale]/(static)/tools/CreateNewModal";
import Legacy from "@/app/[locale]/(static)/tools/LegacyCreateNewModal";

const mock = vi.hoisted(() => ({
  replace: vi.fn(), createProject: vi.fn(), estimateFee: vi.fn(), trackEvent: vi.fn(),
}));
vi.mock("@/app/atoms/atoms", async () => {
  const { atom } = await import("jotai");
  return { modalAtom: atom("setting"), userAtom: atom({ user_id: 42 }),
    createJobContextAtom: atom({ job_type: "asl_translation" }) };
});
vi.mock("@/i18n/navigation", () => ({ useRouter: () => mock }));
vi.mock("next-intl", () => ({ useLocale: () => "en" }));
vi.mock("@/services/useTracking", () => ({ useTracking: () => ({ trackAction: vi.fn() }), trackEvent: mock.trackEvent }));
vi.mock("@/services/projects", () => ({ projectService: mock }));
vi.mock("@/app/[locale]/_components/Modal", () => ({
  default: ({ open, children }: { open: boolean; children: React.ReactNode }) => open ? children : null,
}));
afterEach(() => { cleanup(); sessionStorage.clear(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

it.each([["control", Legacy], ["treatment", CreateNewModalV2]] as const)(
  "%s preserves the ASL draft on timeout and opens the accepted project on retry", async (arm, Component) => {
    vi.stubGlobal("URL", class extends URL { static revokeObjectURL = vi.fn(); });
    sessionStorage.setItem(MATERIAL_KEY, JSON.stringify({
      entry: "material", owner: 42, task: "asl", videoId: "v", seconds: 9.2,
      url: "https://example.invalid/video.mp4", createdAt: Date.now(),
    }));
    mock.estimateFee.mockResolvedValue(8);
    mock.createProject.mockRejectedValueOnce(new ApiError(503, "unavailable"))
      .mockResolvedValueOnce({ project_id: "saved" });
    render(<Provider><Component /></Provider>);
    fireEvent.click(await screen.findByText(/Save & review top-up/));
    expect((await screen.findByRole("alert")).textContent).toContain("settings");
    expect(mock.replace).not.toHaveBeenCalled();
    expect(mock.trackEvent).toHaveBeenCalledWith(expect.objectContaining({
      contentId: `video-task-ui-v1:error:${arm}:asl_translation:create:503`,
    }));
    fireEvent.click(screen.getByText("Retry"));
    await waitFor(() => expect(mock.replace).toHaveBeenCalledWith("/magic/saved"));
    expect(mock.estimateFee).toHaveBeenCalledTimes(2);
    expect(mock.createProject.mock.calls.map(([p]) => p.video_id)).toEqual(["v", "v"]);
    expect(mock.createProject.mock.calls[1][0].job_settings).toEqual(mock.createProject.mock.calls[0][0].job_settings);
  }
);
