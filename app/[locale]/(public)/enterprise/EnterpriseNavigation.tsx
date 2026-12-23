"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useTracking } from "@/services/useTracking";
import { enterpriseLang } from "./copy";

export default function EnterpriseNavigation() {
  const pathname = usePathname();
  const zh = enterpriseLang(useLocale()) === "zh";
  const { trackAction } = useTracking();
  const tabs = [
    {
      href: "/enterprise",
      id: "workflow",
      label: zh ? "企业 AI 工作流" : "AI Workflows",
    },
    {
      href: "/enterprise/data-production",
      id: "data-production",
      label: zh ? "训练与评测数据" : "Data Production",
    },
  ];

  return (
    <nav
      aria-label={zh ? "企业服务导航" : "Enterprise navigation"}
      className="flex flex-wrap gap-1 py-6"
    >
      {tabs.map(({ href, id, label }) => {
        const current = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            onClick={() =>
              trackAction(
                { contentId: `enterprise::${id}`, contentType: "page" },
                "click",
              )
            }
            className={`rounded-full px-3 py-2 text-sm font-medium transition-colors sm:px-5 ${
              current
                ? "bg-[var(--c1)] text-[var(--c6,#fff)]"
                : "text-[var(--c2)] hover:bg-black/5"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
