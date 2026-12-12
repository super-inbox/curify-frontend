import { afterEach, expect, it, vi } from "vitest";
import { assignVisitor, variant, visitorKey } from "../browseExperiment";

afterEach(() => vi.unstubAllGlobals());
it("keeps a browser in the same group across sessions", () => {
  const items = new Map<string, string>();
  vi.stubGlobal("navigator", { userAgent: "Browser" });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key),
    setItem: (key: string, value: string) => items.set(key, value),
  });
  const first = assignVisitor();
  expect(first?.visitor).toBeTruthy();
  expect(items.get(visitorKey)).toBe(first?.visitor);
  expect(assignVisitor()).toEqual(first);
});
it("splits independent visitors approximately evenly", () => {
  const count = Array.from({ length: 10000 }, (_, i) =>
    variant("visitor-" + i.toString(16) + "-test"),
  ).filter((a) => a === "B").length;
  expect(count).toBeGreaterThan(4700);
  expect(count).toBeLessThan(5300);
});
it("preserves links without reliable storage and for bots", () => {
  vi.stubGlobal("localStorage", {
    getItem() {
      throw Error("disabled");
    },
  });
  vi.stubGlobal("navigator", { userAgent: "Browser" });
  expect(assignVisitor()).toBeNull();
  vi.stubGlobal("localStorage", { getItem: () => "known" });
  vi.stubGlobal("navigator", { userAgent: "Googlebot" });
  expect(assignVisitor()).toBeNull();
});
