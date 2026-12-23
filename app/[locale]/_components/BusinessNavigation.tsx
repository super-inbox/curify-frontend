"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { services } from "@/lib/business-services";
import { useTracking } from "@/services/useTracking";

export default function BusinessNavigation() {
  const pathname = usePathname();
  const lang = useLocale() === "zh" ? "zh" : "en";
  const { trackAction } = useTracking();
  const active = services.find((service) => service.href === pathname);
  return (
    <nav
      aria-label={lang === "zh" ? "企业服务" : "For Business"}
      className="grid grid-cols-3 gap-1 py-6 sm:flex sm:items-center sm:gap-2"
    >
      {services.map((service) => {
        const current = active === service;
        return (
          <Link
            key={service.id}
            href={service.href}
            aria-current={current ? "page" : undefined}
            onClick={() =>
              trackAction(
                {
                  contentId: `business:${lang}:tab:${active?.id}:${service.id}`,
                  contentType: "menu_link",
                },
                "click",
              )
            }
            className={`flex min-h-11 items-center justify-center rounded-full px-2 py-2 text-center text-xs font-semibold leading-4 transition-colors sm:px-5 sm:text-sm ${
              current
                ? "bg-[var(--c1)] text-white"
                : "text-neutral-700 hover:bg-neutral-100"
            }`}
          >
            {service[lang]}
          </Link>
        );
      })}
    </nav>
  );
}
