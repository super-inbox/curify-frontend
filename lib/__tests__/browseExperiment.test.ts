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
it("expands treatment to approximately 75% without moving prior treatment visitors to control", () => {
  const visitors = Array.from({ length: 10000 }, (_, i) => "visitor-" + i.toString(16) + "-test");
  const treatment = visitors.filter((visitor) => variant(visitor) === "B");
  expect(treatment.length).toBeGreaterThan(7200);
  expect(treatment.length).toBeLessThan(7800);
  expect(visitors.filter((visitor) => variant(visitor, 50) === "B").every((visitor) => variant(visitor) === "B")).toBe(true);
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

it("keeps account 155 in the preview group without relabeling its anonymous browser cohort", () => {
  vi.stubGlobal("navigator", { userAgent: "Browser" });
  vi.stubGlobal("localStorage", { getItem: () => "known-browser" });
  expect(assignVisitor()?.visitor).toBe("known-browser");
  expect(assignVisitor(155)).toEqual({ arm: "B", visitor: "forced-known-browser" });
  expect(assignVisitor("155")).toEqual(assignVisitor(155));
  expect(assignVisitor(185)).toEqual(assignVisitor());
});
