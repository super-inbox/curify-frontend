"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { useLocale } from "next-intl";
import VideoMaterialEntry from "../_components/VideoMaterialEntry";
import { toCdnUrl } from "@/app/[locale]/_components/CdnImage";
import { useClickTracking } from "@/services/useTracking";

/**
 * Storytelling hero: a strong workflow-led message on the left, a gentle
 * auto-scrolling montage of REAL generated outputs on the right (proof-first,
 * reuses existing CDN assets — purely decorative, the indexable content rail
 * lives below). Respects prefers-reduced-motion. Copy in messages/<locale>/home.json
 * under home.hero.
 */
export default function HomeHero({ montageImages = [] }: { montageImages?: string[] }) {
  const t = useTranslations("home.hero");
  const locale = useLocale();
  const imgs = montageImages.filter(Boolean).slice(0, 18);
  const cols = [0, 1, 2].map((m) => imgs.filter((_, i) => i % 3 === m));

  const trackSecondary = useClickTracking("home-hero:secondary", "topic_capsule", "cards");

  return (
    <section className="relative overflow-hidden">
      <div className="grid items-center gap-8 py-10 lg:grid-cols-2 lg:py-16">
        {/* Left — message */}
        <div className="max-w-xl">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-neutral-900 sm:text-5xl">
            {t("title1")}
            <br />
            <span className="text-purple-600">{t("title2")}</span>
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-neutral-600">
            {t("subtitle")}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <VideoMaterialEntry locale={locale} variant="hero" />
            <Link prefetch={false}
              href="/nano-banana-pro-prompts"
              onClick={trackSecondary}
              className="inline-flex items-center justify-center rounded-xl border border-neutral-300 bg-white px-5 py-3 text-sm font-bold text-neutral-800 transition-colors hover:bg-neutral-50"
            >
              {t("ctaSecondary")}
            </Link>
          </div>
        </div>

        {/* Right — live-output montage (decorative) */}
        {imgs.length > 0 && (
          <div className="hero-montage relative hidden h-[460px] lg:block" aria-hidden="true">
            <div className="grid grid-cols-3 gap-3">
              {cols.map((col, ci) => (
                <div key={ci} className={`marquee-col marquee-col-${ci}`}>
                  {[...col, ...col].map((src, i) => (
                    <div
                      key={i}
                      className="mb-3 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100"
                    >
                      <Image
                        src={toCdnUrl(src)}
                        alt=""
                        width={320}
                        height={426}
                        sizes="(min-width: 1680px) 257px, (min-width: 1024px) 16vw, 1px"
                        loading="lazy"
                        className="aspect-[3/4] w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .hero-montage {
          -webkit-mask-image: linear-gradient(
            to bottom,
            transparent,
            black 12%,
            black 88%,
            transparent
          );
          mask-image: linear-gradient(
            to bottom,
            transparent,
            black 12%,
            black 88%,
            transparent
          );
        }
        .marquee-col {
          animation: hero-scroll 34s linear infinite;
          will-change: transform;
        }
        .marquee-col-1 {
          animation-duration: 46s;
        }
        .marquee-col-2 {
          animation-duration: 40s;
          animation-direction: reverse;
        }
        @keyframes hero-scroll {
          from {
            transform: translateY(0);
          }
          to {
            transform: translateY(-50%);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .marquee-col {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}
