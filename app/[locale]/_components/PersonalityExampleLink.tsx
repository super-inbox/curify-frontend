"use client";
import Link from "next/link";
import { useClickTracking } from "@/services/useTracking";

export default function PersonalityExampleLink({ href, name, locale, children }: { href: string; name: string; locale: string; children: React.ReactNode }) {
  const trackClick = useClickTracking(`ENFP:example:${name}`, "mbti_quiz", "cards");
  return <Link href={href} onClick={() => trackClick()} aria-label={locale === "zh" ? `阅读 ${name} 人物卡片` : `Read ${name} character card`} className="relative block overflow-hidden rounded-2xl shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-600">{children}</Link>;
}
