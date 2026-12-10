import EnfpGuide from "./EnfpGuide";
import PersonalityExampleLink from "@/app/[locale]/_components/PersonalityExampleLink";
import { getMbtiExamplePath } from "@/lib/mbti-example-links";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_URL, CDN_BASE } from "@/lib/constants";
import { getCanonicalUrl, getLanguagesMap } from "@/lib/canonical";
import { MBTI_TYPES, MBTI_META, IP_COLORS, getMbtiMeta } from "@/lib/mbti-meta";
import type { MBTIType } from "@/lib/mbti-meta";
import mbtiCharacters from "@/public/data/mbti_characters.json";
import PersonalityResultClient from "./PersonalityResultClient";
import { setRequestLocale } from "next-intl/server";

type Props = { params: Promise<{ locale: string; type: string }> };

export function generateStaticParams() {
  return MBTI_TYPES.flatMap((type) => [
    { type: type.toUpperCase() },
    { type: type.toLowerCase() },
  ]);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, type } = await params;
  setRequestLocale(locale);
  const mbti = type.toUpperCase();
  if (!MBTI_META[mbti as keyof typeof MBTI_META]) return {};
  const meta = getMbtiMeta(mbti as MBTIType, locale);

  const isEnfpPilot = mbti === "ENFP" && ["en", "zh"].includes(locale);
  const title = isEnfpPilot
    ? (locale === "zh" ? "ENFP 人格：含义、偏好与虚构人物卡片" : "ENFP Personality: Meaning & Fictional Character Cards")
    : `${mbti} — ${meta.tagline}`;
  const description = isEnfpPilot
    ? (locale === "zh" ? "了解 ENFP 四个字母的含义和日常偏好，浏览六张虚构人物卡片，比较不同解读并分享喜欢的示例。" : "Understand what ENFP means, explore everyday preferences, and browse six fictional character cards. Read, compare and share your favorites.")
    : meta.description;
  const canonicalUrl = getCanonicalUrl(locale, `/personality/${mbti}`);

  // Use the first character's image as OG image
  const firstChar = (mbtiCharacters as Record<string, Array<{name:string;img:string;ip:string;templateSlug:string}>>) [mbti]?.[0];
  const ogImage = firstChar
    ? `${CDN_BASE}${firstChar.img}`
    : `${SITE_URL}/images/og-prompts.jpg`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: getLanguagesMap(`/personality/${mbti}`),
    },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      title,
      description,
      siteName: "Curify Studio",
      images: [{ url: ogImage, width: 600, height: 800, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function PersonalityTypePage({ params }: Props) {
  const { locale, type } = await params;
  setRequestLocale(locale);
  const mbti = type.toUpperCase();
  if (!MBTI_META[mbti as keyof typeof MBTI_META]) notFound();
  const meta = getMbtiMeta(mbti as MBTIType, locale);

  const isEnfpPilot = mbti === "ENFP" && ["en", "zh"].includes(locale);
  const chars = (mbtiCharacters as Record<string, Array<{name:string;img:string;ip:string;templateSlug:string}>>) [mbti] ?? [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
      <div className="mx-auto max-w-6xl px-6 pt-12 pb-16 lg:pt-16">
        {isEnfpPilot && <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-purple-500">{locale === "zh" ? "ENFP 视觉指南 · Curify" : "ENFP visual guide · Curify"}</p>
          <h1 className="mt-2 text-5xl font-black tracking-tight text-neutral-900">ENFP</h1>
          <p className="mt-3 text-xl font-semibold text-neutral-700">{meta.tagline}</p>
          <p className="mt-2 text-sm leading-6 text-neutral-600">{locale === "zh" ? "了解四种偏好，比较人物卡片，再选择是否创建或分享。" : "Understand the four preferences, compare character cards, then choose whether to create or share."}</p>
          <a href="#enfp-meaning" className="mt-2 inline-block text-sm font-semibold text-purple-700 underline">{locale === "zh" ? "阅读 ENFP 含义 ↓" : "Read what ENFP means ↓"}</a>
        </header>}
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-12">

          {/* Left: character gallery */}
          <div className="lg:sticky lg:top-8 lg:w-[42%] lg:shrink-0">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-neutral-400">
              {isEnfpPilot ? (locale === "zh" ? "ENFP 人物卡片 · 创意解读" : "ENFP character cards · creative interpretations") : "Your type across universes"}
            </p>
            <div className={isEnfpPilot ? "grid grid-cols-3 gap-3 lg:grid-cols-2 xl:grid-cols-3" : "grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-3"}>
              {chars.slice(0, 6).map((char) => {
                const content = <>

                  <div className="aspect-[3/4] w-full overflow-hidden bg-neutral-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`${CDN_BASE}${char.img}`}
                      alt={`${char.name} — ${mbti}`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent px-2.5 py-2.5">
                    <p className="text-sm font-bold text-white leading-tight">{char.name}</p>
                    <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${IP_COLORS[char.ip] ?? "bg-neutral-100 text-neutral-600"}`}>
                      {char.ip}
                    </span>
                  </div>
                </>;
                return isEnfpPilot ? (
                  <PersonalityExampleLink key={char.name} href={getMbtiExamplePath(char, locale)} name={char.name} locale={locale}>{content}</PersonalityExampleLink>
                ) : <div key={char.name} className="relative overflow-hidden rounded-2xl shadow-sm">{content}</div>;
              })}
            </div>
          </div>

          {/* Right: hero + CTAs */}
          <div className="flex-1 min-w-0">
            {!isEnfpPilot && <><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-purple-500">
              Visual Personality Test · Curify
            </p>
            <h1 className="text-6xl font-black tracking-tight text-neutral-900 lg:text-7xl">{mbti}</h1>
            <p className="mt-3 text-2xl font-semibold text-neutral-700">{meta.tagline}</p>
            <p className="mt-4 text-base text-neutral-500 leading-relaxed max-w-lg">
              {meta.description}
            </p>

            </>}
            {isEnfpPilot && <EnfpGuide locale={locale} />}
            {/* Client: generate buttons + poster + share */}
            <div className="mt-8">
              <PersonalityResultClient mbti={mbti} locale={locale} chars={chars} />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
