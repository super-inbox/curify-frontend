"use client";
import React from "react";
import { useTranslations } from "next-intl";

export default function AslNoResultNotice({ onUpload }: { onUpload: () => void }) {
  const t = useTranslations("magic.errors");
  const tr = (key: string, fallback: string) => t.has(key) ? t(key) : fallback;
  return <section role="status" className="flex flex-col items-center gap-4 max-w-md text-center">
    <h1 className="text-slate-800 text-lg font-semibold">{tr("aslNoResultTitle", "No readable captions were generated")}</h1>
    <p className="text-slate-600">{tr("aslNoResultBody", "We couldn't produce readable ASL captions for this video. No processing credits were deducted for this attempt. You can upload another clip or contact support.")}</p>
    <button type="button" onClick={onUpload} className="px-5 py-2.5 rounded-full border border-gray-300 font-medium hover:bg-gray-50">{tr("aslUploadAnother", "Upload another video")}</button>
  </section>;
}
