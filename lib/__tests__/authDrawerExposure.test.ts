// @vitest-environment jsdom
import { createElement, StrictMode } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useAuthDrawerExposure } from "@/services/useAuthDrawerExposure";
import { trackEvent } from "@/services/useTracking";

vi.mock("@/services/useTracking", () => ({ trackEvent: vi.fn() }));

function Drawer({ mode, loading }: { mode: "signin" | "signup" | null; loading: boolean }) {
  return createElement("div", { ref: useAuthDrawerExposure(mode, loading) });
}
const view = (mode: "signin" | "signup" | null, loading = false) =>
  createElement(StrictMode, null, createElement(Drawer, { mode, loading }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("counts once per visible opening across mode changes, loading, closing and reopening", () => {
  let show: (ratio: number) => void;
  const observe = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(cb: (entries: Partial<IntersectionObserverEntry>[]) => void) {
      show = ratio => cb([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]);
    }
    observe = observe;
    disconnect = vi.fn();
  });
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  const { rerender } = render(view(null));
  rerender(view("signin", true));
  expect(observe).not.toHaveBeenCalled();
  rerender(view("signin"));
  expect(observe).not.toHaveBeenCalled();
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(observe).toHaveBeenCalledTimes(1);
  show!(0.1);
  expect(trackEvent).not.toHaveBeenCalled();
  show!(1);
  show!(1);
  rerender(view("signup"));
  rerender(view("signup", true));
  rerender(view("signup"));
  expect(trackEvent).toHaveBeenCalledTimes(1);
  expect(trackEvent).toHaveBeenCalledWith({contentId:"auth-drawer:view:signin",contentType:"menu_link",actionType:"view"});
  rerender(view(null));
  rerender(view("signup"));
  const stale = show!;
  rerender(view(null));
  stale(1);
  expect(trackEvent).toHaveBeenCalledTimes(1);
  rerender(view("signup"));
  show!(1);
  expect(trackEvent).toHaveBeenCalledTimes(2);
  expect(trackEvent).toHaveBeenLastCalledWith({contentId:"auth-drawer:view:signup",contentType:"menu_link",actionType:"view"});
});
