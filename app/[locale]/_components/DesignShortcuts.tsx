"use client";

import { ShoppingBag, BookOpen, Package, Sticker } from "lucide-react";
import { useTracking } from "@/services/useTracking";
import { openDesignEntry } from "@/lib/designEntry";

const entries = [
  ["product", "E-commerce", "电商", ShoppingBag],
  ["education", "Education", "教育", BookOpen],
  ["packaging", "Packaging", "包装", Package],
  ["merch", "Stickers", "贴纸", Sticker],
] as const;

export default function DesignShortcuts({
  locale,
  query,
  subject,
  close,
}: {
  locale: string;
  query: string;
  subject: string;
  close: () => void;
}) {
  const zh = locale.startsWith("zh");
  const { track } = useTracking();
  return (
    <div className="@container px-1 pb-1.5">
      <div className="flex items-center gap-0.5 @lg:gap-2">
        {entries.map(([domain, en, cn, Icon]) => (
          <button
            key={domain}
            type="button"
            onClick={() => {
              close();
              track({
                contentId: "design-shortcut:" + domain,
                contentType: "topic_capsule",
                actionType: "click",
              });
              openDesignEntry(locale, domain, "shortcut", query, subject);
            }}
            className="flex min-w-0 flex-auto cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-full bg-neutral-50 py-2 text-[clamp(9px,3.5cqw,14px)] font-semibold tracking-tight text-neutral-800 hover:bg-purple-50 hover:text-purple-700 disabled:opacity-50 @lg:flex-none @lg:px-3"
          >
            <Icon size={15} className="hidden text-purple-600 @lg:block" />
            {zh ? cn : en}
          </button>
        ))}
      </div>
    </div>
  );
}
