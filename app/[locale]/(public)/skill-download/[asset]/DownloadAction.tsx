"use client";

import { useEffect, useState } from "react";
import { useAtom, useSetAtom } from "jotai";
import { drawerAtom, userAtom } from "@/app/atoms/atoms";
import { skillDownloads, type SkillAsset } from "@/lib/skillDownloads";

export default function DownloadAction({asset}: {asset:SkillAsset}) {
  const [user, setUser] = useAtom(userAtom);
  const open = useSetAtom(drawerAtom);
  const [status, setStatus] = useState<"checking"|"signin"|"done"|"retry">("checking");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    function signIn() {
      if (signal.aborted) return;
      if (localStorage.getItem("curifyUser")) setUser(null);
      setStatus("signin");
      open("signin");
    }
    async function start() {
      setStatus("checking");
      const token = localStorage.getItem("access_token");
      if (!token) return signIn();
      const res = await fetch("/api/skill-download?asset="+asset, {
        method:"POST", headers:{Authorization:"Bearer "+token}, signal, cache:"no-store",
      });
      if (signal.aborted) return;
      if (res.status === 401) {
        if (localStorage.getItem("access_token") !== token) throw Error();
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        return signIn();
      }
      if (!res.ok || !res.headers.get("content-disposition")?.startsWith("attachment")) throw Error();
      const file = await res.blob();
      if (signal.aborted) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = skillDownloads[asset].name;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      setStatus("done");
    }
    start().catch(() => {if (!signal.aborted) setStatus("retry");});
    return () => controller.abort();
  }, [asset, user?.user_id, attempt, open, setUser]);

  return <div className="my-6">
    <p role="status">{{
      checking:"Preparing your download…",
      signin:"Sign in to continue. Your download will start automatically.",
      done:"Download requested. If it did not start, try again.",
      retry:"We couldn’t prepare the file. Please try again.",
    }[status]}</p>
    {status !== "checking" && <button className="my-4 rounded-xl bg-purple-700 px-5 py-3 font-semibold text-white" onClick={() => status === "signin" ? open("signin") : retry(v=>v+1)}>
      {status === "signin" ? "Sign in" : status === "done" ? "Download again" : "Try again"}
    </button>}
  </div>;
}
