// @vitest-environment jsdom
import React from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { afterEach, expect, it, vi } from "vitest";
import { drawerAtom, userAtom } from "@/app/atoms/atoms";
import { useAuthContinuation, type SignedInUser } from "@/services/useAuthContinuation";

vi.mock("@/services/useTracking", () => ({ trackEvent: vi.fn() }));
const account: SignedInUser = { user_id: "23", email: "test@example.invalid" };
afterEach(() => {
  cleanup();
  localStorage.clear();
  history.replaceState(null, "", "/");
});

function setup() {
  const store = createStore();
  store.set(userAtom, null);
  const wrapper = ({ children }: { children: React.ReactNode }) => React.createElement(Provider, { store }, children);
  const hook = renderHook(() => useAuthContinuation(), { wrapper });
  const signIn = () => act(() => {
    store.set(userAtom, account);
    store.set(drawerAtom, null);
  });
  return { store, wrapper, hook, signIn };
}

it("waits for sign-in and the drawer close, then resumes exactly once", () => {
  const { store, hook } = setup();
  const resume = vi.fn();
  act(() => hook.result.current("video-tool", resume));
  expect(store.get(drawerAtom)).toBe("signin");
  act(() => store.set(userAtom, account));
  expect(resume).not.toHaveBeenCalled();
  act(() => store.set(drawerAtom, null));
  expect(resume).toHaveBeenCalledExactlyOnceWith(account);
  act(() => store.set(userAtom, { ...account }));
  expect(resume).toHaveBeenCalledTimes(1);
});

it("cancels dismissed or navigated-away actions", () => {
  const { store, hook, signIn } = setup();
  const dismissed = vi.fn();
  const navigated = vi.fn();
  act(() => hook.result.current("print", dismissed));
  act(() => store.set(drawerAtom, null));
  act(() => hook.result.current("search", navigated));
  history.replaceState(null, "", "/another");
  signIn();
  expect(dismissed).not.toHaveBeenCalled();
  expect(navigated).not.toHaveBeenCalled();
});

it("resumes only the last action across multiple mounted launchers", () => {
  const { wrapper, hook, signIn } = setup();
  const later = renderHook(() => useAuthContinuation(), { wrapper });
  const old = vi.fn();
  const next = vi.fn();
  act(() => hook.result.current("tool", old));
  act(() => later.result.current("save", next));
  signIn();
  expect(old).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledExactlyOnceWith(account);
});
