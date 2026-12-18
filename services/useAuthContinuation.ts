"use client";

import { atom, useAtomValue, useStore } from "jotai";
import { useCallback, useEffect, useRef } from "react";
import { drawerAtom, userAtom } from "@/app/atoms/atoms";
import { trackEvent } from "@/services/useTracking";
import type { User, UserSession } from "@/types/auth";

export type SignedInUser = User | UserSession;

type Continuation = {
  owner: symbol;
  location: string;
  reason: string;
  run: (user: SignedInUser) => void;
};

const continuationAtom = atom<Continuation | null>(null);

export function useAuthContinuation() {
  const owner = useRef(Symbol());
  const store = useStore();
  const user = useAtomValue(userAtom);
  const drawer = useAtomValue(drawerAtom);

  useEffect(() => () => {
    if (store.get(continuationAtom)?.owner === owner.current) store.set(continuationAtom, null);
  }, [store]);

  useEffect(() => {
    const pending = store.get(continuationAtom);
    if (pending?.owner !== owner.current || drawer === "signin" || drawer === "signup") return;
    store.set(continuationAtom, null);
    if (!user?.user_id || drawer !== null || window.location.pathname + window.location.search !== pending.location) return;
    trackEvent({ contentId: `auth:resumed:${pending.reason}`, contentType: "menu_link", actionType: "click" });
    pending.run(user);
  }, [drawer, store, user]);

  return useCallback((reason: string, run: Continuation["run"]) => {
    store.set(continuationAtom, { owner: owner.current, location: window.location.pathname + window.location.search, reason, run });
    store.set(drawerAtom, "signin");
  }, [store]);
}
