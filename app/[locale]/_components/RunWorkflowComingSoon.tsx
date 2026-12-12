"use client";

import { useLocale } from "next-intl";
import { useTracking } from "@/services/useTracking";
import { openDesignEntry, type Domain } from "@/lib/designEntry";

export default function RunWorkflow({ domain }: { domain: string }) {
  const locale = useLocale();
  const { track } = useTracking();
  return (
    <button type="button" onClick={() => {
      track({contentId: `workflow-run-all:${domain}`, contentType: "topic_capsule", actionType: "click"});
      openDesignEntry(locale, domain as Domain, "workflow");
    }} className="shrink-0 cursor-pointer rounded-xl bg-gradient-to-r from-[#5a50e5] to-[#7f76ff] px-4 py-2 text-sm font-bold text-white shadow-sm hover:opacity-90">
      {locale.startsWith("zh") ? "运行工作流" : "Run Workflow"} →
    </button>
  );
}
