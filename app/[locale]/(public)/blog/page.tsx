"use client";

import Link from "next/link";
import CdnImage from "../../_components/CdnImage";
import { useTranslations } from "next-intl";
import { useState, useMemo, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import blogsData from "@/public/data/blogs.json";
import { blogPosts as blogPostsConfig } from "./[slug]/utils/blog-config";

// Category slug → display label. Matches BlogCategoryLabel pillars so a
// click on a per-page category chip (which links here with ?category=)
// pre-selects the corresponding filter chip below.
const CATEGORY_SLUG_TO_LABEL: Record<string, string> = {
  "nano-template":       "Nano Template",
  "creator-tools":       "Creator Tools",
  "design-branding":     "Design & Branding",
  "merch-pod":           "Merch & POD",
  "video-dubbing":       "Video Dubbing",
  "content-automation":  "Content Automation",
  "programmatic-seo":    "Programmatic SEO",
  "learning-education":  "Learning & Education",
  "ds-ai-engineering":   "DS & AI Engineering",
  "ai-strategy":         "AI Strategy",
};

interface BlogPost {
  slug: string;
  title: string;
  date: string;
  readTime: string;
  tag: string;
  image: string;
  category?: string;
}

// Pillar labels shown in the tag filter row — the order also controls
// the filter pill order. Drop a pillar here to remove it from the
// filter; the hub for each pillar is still a regular post in the feed
// so it stays reachable.
const PILLAR_LABELS = [
  "Nano Template",
  "Creator Tools",
  "Design & Branding",
  "Merch & POD",
  "Video Dubbing",
  "Content Automation",
  "Programmatic SEO",
  "Learning & Education",
  "DS & AI Engineering",
  "AI Strategy",
];

export default function BlogListPage() {
  const t = useTranslations("blog");
  const { locale } = useParams() as { locale: string };
  const searchParams = useSearchParams();
  const [selectedTag, setSelectedTag] = useState<string>("All");

  // ?category=<slug> arrives from per-blog BlogCategoryLabel chips —
  // pre-select the matching pillar filter so the index opens already
  // filtered. Empty / unknown slug → "All" (default).
  useEffect(() => {
    const catSlug = searchParams.get("category");
    const mapped = catSlug ? CATEGORY_SLUG_TO_LABEL[catSlug] : null;
    setSelectedTag(mapped || "All");
  }, [searchParams]);

  // public/data/blogs.json is the single source of truth for the feed
  // catalog. The file is hand-curated and not strictly chronological,
  // so sort by parsed date (most recent first) at render time.
  const blogPosts = useMemo(() => {
    return (blogsData as BlogPost[]).slice().sort((a, b) => {
      const da = Date.parse(a.date) || 0;
      const db = Date.parse(b.date) || 0;
      return db - da;
    });
  }, []);

  const filteredPosts = useMemo(() => {
    if (selectedTag === "All") return blogPosts;
    // Match against the post's tag OR its category's pillar label —
    // covers older posts (which used short tag strings like "Strategy"
    // for AI Strategy) and lets a category-only post still surface.
    return blogPosts.filter((post) => {
      if (post.tag === selectedTag) return true;
      const cat = (post as BlogPost).category;
      if (cat && CATEGORY_SLUG_TO_LABEL[cat] === selectedTag) return true;
      return false;
    });
  }, [blogPosts, selectedTag]);

  const blogHref = (slug: string) => `${locale === "en" ? "" : `/${locale}`}/blog/${slug}`;

  // Per-post localized title from messages/<locale>/blog.json. Each post's
  // namespace is registered in blog-config.ts (slug → namespace map). Falls
  // back to the catalog's English title when the locale lookup misses,
  // which preserves the previous behaviour for any slug not yet registered.
  const localizedTitle = (post: BlogPost) => {
    const namespace = blogPostsConfig[post.slug as keyof typeof blogPostsConfig]?.namespace;
    if (namespace && t.has(`${namespace}.title`)) {
      return t(`${namespace}.title`);
    }
    return post.title;
  };

  return (
    <div className="pt-2 pb-16">
      <div className="mx-auto max-w-[1400px] px-4">

        <h1 className="mb-6 text-4xl font-bold text-neutral-900">{t("latestArticles")}</h1>

        {/* ── Tag Filter ───────────────────────────────────────────────── */}
        <div className="mb-6 flex flex-wrap gap-2">
          {["All", ...PILLAR_LABELS].map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                selectedTag === tag
                  ? "bg-purple-600 text-white"
                  : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* ── Post Grid ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredPosts.map((post) => (
            <Link
              href={blogHref(post.slug)}
              key={post.slug}
              className="group overflow-hidden rounded-xl border border-neutral-200 shadow-sm transition hover:shadow-md"
            >
              <div className="relative h-48 w-full bg-neutral-100">
                <CdnImage
                  src={post.image}
                  alt={localizedTitle(post)}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="p-5">
                <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-purple-600">
                  {post.tag}
                </div>
                <div className="mb-2 text-xs text-neutral-400">
                  {post.date} · {post.readTime}
                </div>
                <h2 className="text-base font-semibold leading-snug text-neutral-900 transition group-hover:text-purple-700">
                  {localizedTitle(post)}
                </h2>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
