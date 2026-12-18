import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import BrowsePreviewLocal from "../BrowsePreviewLocal";
import { useSessionStartTracker } from "@/services/useTracking";
import { apiClient } from "@/services/api";
import { createPreviewShare, rememberPreviewShare } from "@/lib/browsePreviewShare";

vi.mock("@/services/api", () => ({ apiClient: { request: vi.fn() } }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("../BrowsePreviewForm", () => ({ default: () => null }));
vi.mock("../CdnImage", () => ({ default: () => null }));
vi.mock("@/lib/browseExperiment", () => ({
  assignVisitor: () => ({ arm: "B", visitor: "browser" }),
  experiment: "browse-v1",
  exposureKey: "exposure",
}));

class MockObserver {
  observe() {}
  disconnect() {}
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("IntersectionObserver", MockObserver);
  vi.stubGlobal("ResizeObserver", MockObserver);
  vi.spyOn(window.navigator, "userAgent", "get").mockReturnValue("iPhone");
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

function renderPreview() {
  const data = (id: string) => JSON.stringify({
    title: id, image: "/public-image.jpg", createHref: "/nano-template/travel#reproduce",
    detailHref: `/nano-template/travel/example/${id}`, kind: "template",
  });
  render(
    <>
      <div className="grid">
        <div data-browse-preview={data("Beijing")}>Card one</div>
        <div data-browse-preview={data("Tokyo")}>Card two</div>
      </div>
      <BrowsePreviewLocal locale="en" />
    </>,
  );
  fireEvent.click(screen.getByText("Card one"));
}

function eventIds() {
  return vi.mocked(apiClient.request).mock.calls.map(([, options]) =>
    JSON.parse(String(options?.body)).content_id,
  );
}

it("shares the selected image and records the same ID on the sender and recipient", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "share", { configurable: true, value: share });
  renderPreview();
  fireEvent.click(screen.getByRole("button", { name: "Tokyo" }));
  fireEvent.click(screen.getByRole("button", { name: "Share this image" }));
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
  const url = new URL(share.mock.calls[0][0].url);
  const id = url.searchParams.get("utm_content");
  expect(url.pathname).toBe("/nano-template/travel/example/Tokyo");
  expect(share.mock.calls[0][0].title).toBe("Tokyo");
  await waitFor(() => expect(eventIds()).toContain(`browse-preview-share:sent:${id}`));

  cleanup();
  localStorage.clear();
  window.history.replaceState(null, "", url.pathname + url.search);
  // A recipient may already have a site session.
  sessionStorage.setItem("_curify_session_view_fired", "1");
  const first = renderHook(() => useSessionStartTracker());
  first.unmount();
  renderHook(() => useSessionStartTracker());
  expect(eventIds().filter((value) => value === `browse-preview-share:landed:${id}`)).toHaveLength(1);
});

it("copies the public link using the share menu inside the modal", async () => {
  Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  renderPreview();
  fireEvent.click(screen.getByRole("button", { name: "Share this image" }));
  const copy = screen.getByRole("button", { name: "Copy link" });
  expect(copy.closest('[role="dialog"]')).toBeTruthy();
  fireEvent.click(copy);
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.stringContaining("/travel/example/Beijing?")));
});

it("does not count opening a shared URL in the sender's browser", () => {
  const id = "d254efc7-1679-4da4-bd7b-49252a672aed";
  const share = createPreviewShare("/nano-banana-pro-prompts/123", id)!;
  const url = new URL(share.url);
  rememberPreviewShare(id);
  window.history.replaceState(null, "", url.pathname + url.search);
  renderHook(() => useSessionStartTracker());
  expect(eventIds()).not.toContain(`browse-preview-share:landed:${id}`);
});

it("does not count cancelling native share or silently copy the link", async () => {
  const share = vi.fn().mockRejectedValue(new DOMException("Cancelled", "AbortError"));
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "share", { configurable: true, value: share });
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  renderPreview();
  fireEvent.click(screen.getByRole("button", { name: "Share this image" }));
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
  expect(writeText).not.toHaveBeenCalled();
  expect(eventIds().some((id) => id.startsWith("browse-preview-share:sent:"))).toBe(false);
});
