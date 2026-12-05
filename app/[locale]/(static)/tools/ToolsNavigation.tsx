"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export default function ToolsNavigation() {
  const pathname = usePathname();
  const zh = useLocale() === "zh";
  const activeMcp = pathname.startsWith("/tools/mcp");
  return (
    <nav aria-label={zh ? "工具导航" : "Tools navigation"} className="relative mx-auto flex max-w-[1400px] justify-start gap-1 px-6 py-6 sm:px-10">
      {[{ href: "/tools", label: "Tools", active: !activeMcp },
        { href: "/tools/mcp", label: "MCP", active: activeMcp }].map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={tab.active ? "page" : undefined}
          className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${tab.active
            ? "bg-[var(--c1)] text-[var(--c6,#fff)]" : "text-[var(--c2)] hover:bg-black/5"}`}>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
