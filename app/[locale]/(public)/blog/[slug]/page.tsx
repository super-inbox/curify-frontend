import type { ReactNode } from "react";
import Image from "next/image";
import ShareButton from "@/app/[locale]/_components/ShareButton";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import CdnImage from "@/app/[locale]/_components/CdnImage";
import { notFound } from "next/navigation";
import RelatedBlogs from "@/app/[locale]/_components/RelatedBlogs";
import BlogCTACard from "@/app/[locale]/_components/BlogCTACard";
import WorldCupCalendarCard from "@/app/[locale]/_components/WorldCupCalendarCard";
import NanoBananaExamples from "./NanoBananaExamples";
import BlogRelatedHubs from "./BlogRelatedHubs";
import CodeBlockCopyButtons from "./components/CodeBlockCopyButtons";
import BlogCategoryLabel from "@/app/[locale]/_components/BlogCategoryLabel";
import AutoTableOfContents from "@/app/[locale]/_components/AutoTableOfContents";

// WC-themed blog posts that surface the calendar widget between the
// body and the bottom CTA. Reader-mindset placement — the reader has
// finished the post and is in a "what next" moment; calendar drives
// to /topics/world-cup. Auto-hides via the widget's own
// tournamentPhase("after") guard once the tournament ends.
const WC_BLOG_SLUGS = new Set([
  "world-cup-2026-top-contenders",
  "world-cup-2026-ai-prompt-hub",
  "fifa-2026-host-city-travel-guide",
  "argentina-france-2022-world-cup-final",
  "brazil-argentina-soccer-poster-prompts",
  "france-soccer-poster-prompts",
  "portugal-soccer-poster-prompts",
  "ai-1v1-soccer-rivalry-prompts",
]);

// Per-WC-slug → topic page slug. Country-specific posts route to their
// country-WC topic page; multi-country / generic posts route to the
// parent /topics/world-cup hub. Added 2026-06-09 to make WC blog hero
// images clickable through to the topic page (deeper-conversion
// surface — the topic has gallery + templates + cross-blog links).
const WC_BLOG_HERO_TOPIC: Record<string, string> = {
  "world-cup-2026-top-contenders": "world-cup",
  "world-cup-2026-ai-prompt-hub": "world-cup",
  "fifa-2026-host-city-travel-guide": "world-cup",
  "argentina-france-2022-world-cup-final": "world-cup",
  "brazil-argentina-soccer-poster-prompts": "world-cup",
  "france-soccer-poster-prompts": "france-world-cup",
  "portugal-soccer-poster-prompts": "portugal-world-cup",
  "ai-1v1-soccer-rivalry-prompts": "world-cup",
};
import { blogPosts, availableKeys } from "./utils/blog-config";
import { formatContent } from "./utils/content-formatters";
import { getVideoDubbingUrl, getSubtitleGeneratorUrl } from "./utils/blog-helpers";
import { DynamicThumbnail } from "./components/DynamicThumbnail";
import YoutubeTranslationContent from "./components/YoutubeTranslationContent";
import VoiceCloningContent from "./components/VoiceCloningContent";
import VoiceCloningToolsContent from "./components/VoiceCloningToolsContent";
import AslTranslationContent from "./components/AslTranslationContent";
import NanoTemplateContent from "./components/NanoTemplateContent";
import NanoBananaContent from "./components/NanoBananaContent";
import VideoTranscriptionContent from "./components/VideoTranscriptionContent";
import TenPromptingTipsNanoBananaContent from "./components/TenPromptingTipsNanoBananaContent";
import TenPromptingTipsVideoGenerationContent from "./components/TenPromptingTipsVideoGenerationContent";
import LipSyncContent from "./components/LipSyncContent";
import LipSyncTechnicalContent from "./components/LipSyncTechnicalContent";
import ImageGenerationModelComparisonContent from "./components/ImageGenerationModelComparisonContent";
import AiContentDistributionSystemContent from "./components/AiContentDistributionSystemContent";
import InfographicContent from "./components/InfographicContent";
import ImageToNarrativeVideoContent from "./components/ImageToNarrativeVideoContent";
import SeriesInfographicVsNotebookLMContent from "./components/SeriesInfographicVsNotebookLMContent";
import GenericBlogContent from "./components/GenericBlogContent";
import MBTICharacterGeneratorContent from "./components/MBTICharacterGeneratorContent";
import ContentTaggingSystemContent from "./components/ContentTaggingSystemContent";
import BilingualFlashcardsContent from "./components/BilingualFlashcardsContent";
import UGCVideoTranslationContent from "./components/UGCVideoTranslationContent";
import AIFacelessChannelPipelineWrapper from './components/AIFacelessChannelPipelineWrapper';
import AgenticGenerativeCapabilityContent from "./components/AgenticGenerativeCapabilityContent";
import blogsData from "@/public/data/blogs.json";
import ToolsGrid from "@/app/[locale]/_components/ToolsGrid";
import { TOOL_REGISTRY } from "@/lib/tools-registry";
import ExampleImagesGrid from "@/app/[locale]/(static)/nano-template/[slug]/ExampleImagesGrid";
import CdnVideo from "@/app/[locale]/_components/CdnVideo";
import { cdn } from "@/lib/cdn";
import nanoInspirationData from "@/public/data/nano_inspiration.json";

// Build example_id → template_id lookup at module init (server-component
// load = once per deploy). Lets the hero auto-deriver below resolve any
// /images/nano_insp/<example-id>.jpg URL to /nano-template/<slug>/example/
// <example-id> with no per-blog config. Catalog is ~2,900 entries today
// so the Map is small.
const NANO_EXAMPLE_TO_TEMPLATE: Map<string, string> = new Map(
  (nanoInspirationData as Array<{ id?: string; template_id?: string }>)
    .filter((e) => !!e?.id && !!e?.template_id)
    .map((e) => [e.id as string, e.template_id as string]),
);
function deriveHeroLinkFromImage(imageSrc: string | undefined): string | null {
  if (!imageSrc) return null;
  const m = imageSrc.match(/^\/images\/nano_insp\/(template-[^/]+)\.jpg$/);
  if (!m) return null;
  const exampleId = m[1];
  const templateId = NANO_EXAMPLE_TO_TEMPLATE.get(exampleId);
  if (!templateId) return null;
  const templateSlug = templateId.replace(/^template-/, "");
  return `/nano-template/${templateSlug}/example/${exampleId}`;
}
import { routing } from "@/i18n/routing";
import { getCanonicalUrl, getLanguagesMap } from "@/lib/canonical";

// Bundled-data page (blogPosts/blogsData + i18n) -> prerender per locale x slug
// and serve from the edge cache instead of re-rendering on every hit. Must
// enumerate BOTH params so all locales prerender (slug-only would leave non-en
// locales on-demand). Cached until next deploy. Previously force-dynamic.
// NOTE: this page sets its own canonical + hreflang below (it didn't before —
// it relied on the shared layout, which only produces a correct canonical when
// rendered dynamically). The values match what the layout emitted, so SEO is
// unchanged.
export const revalidate = false;
export async function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    Object.keys(blogPosts).map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  
  const blogConfig = blogPosts[slug as keyof typeof blogPosts];
  if (!blogConfig) {
    // An unknown slug must NOT advertise itself as a real document.
    //
    // Returning only a title let `(public)/layout.tsx` supply its path-derived
    // `alternates.canonical`, so every nonexistent /blog/* URL answered HTTP
    // 200 (notFound() is swallowed under this layout — see
    // project_sitewide_soft_404) with a self-canonical claiming to be a
    // distinct document, alongside a `noindex`. noindex + self-canonical is a
    // contradiction: one says "do not index this URL", the other says "this
    // URL is the canonical version of itself".
    //
    // `alternates: {}` overrides the layout's block, since Next merges
    // metadata by replacing a field wholesale rather than deep-merging it.
    // The middleware 404 is the real fix; this makes the body honest even for
    // a request that slips past it.
    return {
      title: "Blog Post Not Found",
      robots: { index: false, follow: false },
      alternates: {},
    };
  }

  // Per-locale canonical + hreflang, derived from params (NOT request headers),
  // so the output is identical whether this page is prerendered or dynamic.
  // Matches what the shared layout previously emitted for /blog/<slug>.
  const authoredLocales = blogsData.find(blog => blog.slug === slug)?.locales;
  const isUnauthoredFallback = !!authoredLocales && !authoredLocales.includes(locale);
  const canonicalLocale = isUnauthoredFallback ? (authoredLocales.includes("en") ? "en" : authoredLocales[0]) : locale;
  const alternates = {
    canonical: getCanonicalUrl(canonicalLocale, `/blog/${slug}`),
    languages: getLanguagesMap(`/blog/${slug}`, authoredLocales ?? routing.locales),
  };
  const editorialRobots = authoredLocales ? { index: !isUnauthoredFallback, follow: true } : undefined;
  const metadataTitle = (title: string) => ["ai-packaging-design-guide", "ai-industrial-design-concept-review"].includes(slug) ? `${title} | Curify Studio` : title;

  try {
    const t = await getTranslations({ locale, namespace: `blog.${blogConfig.namespace}` });
    
    // Check if the namespace actually has the expected keys
    const hasTitle = t.has(blogConfig.titleKey);
    const hasDescription = t.has(blogConfig.descriptionKey);
    
    if (!hasTitle || !hasDescription) {
      console.warn(`Missing translation keys in namespace blog.${blogConfig.namespace}:`, {
        hasTitle,
        hasDescription,
        availableKeys: Object.keys(t).filter(k => !['rich', 'markup', 'raw', 'has'].includes(k))
      });
      // getTranslations returns a callable translator even when the requested
      // namespace is absent. Throw explicitly so the English fallback below
      // runs instead of rendering the dot-path key in non-English locales.
      throw new Error(`Incomplete blog namespace: blog.${blogConfig.namespace}`);
    }
    
    const metadata: Metadata = {
      title: metadataTitle(t(blogConfig.titleKey)),
      description: t(blogConfig.descriptionKey),
      alternates,
      robots: editorialRobots,
    };
    
    // Add SEO keywords if available
    if (t.has('seoKeywords')) {
      metadata.keywords = t('seoKeywords');
    }
    
    // Add custom meta description if available (overrides the default description)
    if (t.has('metaDescription')) {
      metadata.description = t('metaDescription');
    }
    
    return metadata;
  } catch (error) {
    // Fallback to English translations if locale translations not found
    try {
      const t = await getTranslations({ locale: 'en', namespace: `blog.${blogConfig.namespace}` });
      
      const metadata: Metadata = {
        title: metadataTitle(t(blogConfig.titleKey)),
        description: t(blogConfig.descriptionKey),
        alternates,
        robots: editorialRobots,
      };
      
      // Add SEO keywords if available
      if (t.has('seoKeywords')) {
        metadata.keywords = t('seoKeywords');
      }
      
      // Add custom meta description if available (overrides the default description)
      if (t.has('metaDescription')) {
        metadata.description = t('metaDescription');
      }
      
      return metadata;
    } catch (fallbackError) {
      // Final fallback if even English fails
      return {
        title: slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        description: "Learn more about AI-powered content creation tools",
        alternates,
        robots: editorialRobots,
      };
    }
  }
}


export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  
  const blogConfig = blogPosts[slug as keyof typeof blogPosts];
  if (!blogConfig) {
    notFound();
  }

  // Find the full blog data to check for useMermaidThumbnail
  const blogData = blogsData.find((blog: any) => blog.slug === slug) as any;
  const useMermaidThumbnail = blogData?.useMermaidThumbnail || false;
  const thumbnailType = blogData?.thumbnailType || '';

  const t = await getTranslations({ locale, namespace: `blog` });

  // Get English fallback translations if current locale is not English
  let tEn = null;
  if (locale !== 'en') {
    try {
      tEn = await getTranslations({ locale: 'en', namespace: `blog` });
    } catch (error) {
      // If English translations fail, we'll use defaults
    }
  }

  // Try to get namespace-specific translations with fallback
  let tNamespace = null;
  try {
    const candidate = await getTranslations({ locale, namespace: `blog.${blogConfig.namespace}` });
    // Missing namespaces do not make getTranslations throw. Verify the title
    // key before accepting the translator so English-only releases degrade to
    // readable English rather than visible dot-path keys.
    if (!candidate.has(blogConfig.titleKey)) {
      throw new Error(`Missing blog namespace: blog.${blogConfig.namespace}`);
    }
    tNamespace = candidate;
  } catch (error) {
    // Fallback to English if locale translations not found
    try {
      tNamespace = await getTranslations({ locale: 'en', namespace: `blog.${blogConfig.namespace}` });
    } catch (fallbackError) {
      // If even English fails, tNamespace will remain null and we'll use defaults
    }
  }

  const currentKeys = availableKeys[blogConfig.namespace] || [];

  // Safe translation helper that only accesses known keys. Accepts either a
  // plain string default (legacy callers) or a next-intl-style options object
  // `{ defaultValue: ... }`. Content components in this directory commonly use
  // the options-object form to gate conditional rendering — e.g.
  // `t("step4Title", { defaultValue: null }) && <Card />`. Without the unwrap
  // below, missing keys returned the entire options object (truthy), causing
  // empty step/section cards to render on posts that didn't define those keys.
  const safeT = (key: string, defaultValueOrOptions: string | { defaultValue: unknown } = ""): string => {
    const resolvedDefault =
      defaultValueOrOptions && typeof defaultValueOrOptions === "object" && "defaultValue" in defaultValueOrOptions
        ? defaultValueOrOptions.defaultValue
        : defaultValueOrOptions;

    if (!currentKeys.includes(key)) {
      // Cast preserves the consumer prop signature `(key, default?) => string`.
      // When callers passed `{ defaultValue: null }` for conditional gating,
      // the unwrapped null returns and is still falsy in JSX truthiness checks.
      return resolvedDefault as string;
    }

    // Use namespace-specific translations if available
    if (tNamespace) {
      try {
        const result = tNamespace(key);
        // If the result is the same as the key, it means translation wasn't found
        if (result === key) {
          return resolvedDefault as string;
        }
        return result;
      } catch (error) {
        return resolvedDefault as string;
      }
    }

    return resolvedDefault as string;
  };

  // Helper to check if a translation key exists
  const hasKey = (key: string) => {
    return currentKeys.includes(key);
  };

  // Rich-text translation helper for strings that need inline emphasis
  // (e.g. "<emphasis>see</emphasis>") without resorting to
  // dangerouslySetInnerHTML. Returns null when the key or namespace
  // translator isn't available so callers can fall back to safeT().
  const richT = (
    key: string,
    tags: Record<string, (chunks: ReactNode) => ReactNode>
  ): ReactNode => {
    if (!currentKeys.includes(key) || !tNamespace) {
      return null;
    }
    try {
      return tNamespace.rich(key, tags);
    } catch (error) {
      return null;
    }
  };

  // Pre-load array data for the component
  let arrayData: Record<string, any> = {};
  try {
    // Try to load the current locale data
    const currentLocaleData = await import(`@/messages/${locale}/blog.json`) as { default: Record<string, any> };
    const currentNamespace = currentLocaleData.default[blogConfig.namespace];
    if (currentNamespace) {
      // Extract only array keys and special HTML content keys
      const arrayKeys = currentKeys.filter(key => 
        key.includes('Steps') || 
        key.includes('Features') || 
        key.includes('Checklist') || 
        key.includes('Tasks') || 
        key.includes('Content') || 
        key.includes('Table') ||
        key.includes('TemplateDisplay')
      );
      arrayKeys.forEach(key => {
        if (currentNamespace[key]) {
          arrayData[key] = currentNamespace[key];
        }
      });
    }
  } catch (error) {
    // If loading current locale fails, try English fallback
    try {
      const englishData = await import(`@/messages/en/blog.json`) as { default: Record<string, any> };
      const englishNamespace = englishData.default[blogConfig.namespace];
      if (englishNamespace) {
        // Extract only array keys and special HTML content keys
        const arrayKeys = currentKeys.filter(key => 
          key.includes('Steps') || 
          key.includes('Features') || 
          key.includes('Checklist') || 
          key.includes('Tasks') || 
          key.includes('Content') || 
          key.includes('Table') ||
          key.includes('TemplateDisplay')
        );
        arrayKeys.forEach(key => {
          if (englishNamespace[key]) {
            arrayData[key] = englishNamespace[key];
          }
        });
      }
    } catch (fallbackError) {
      // If even English fails, arrayData remains empty
    }
  }

  const displayTitle = tNamespace
    ? (tNamespace.has("displayTitle")
        ? tNamespace("displayTitle")
        : tNamespace(blogConfig.titleKey))
    : slug.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

  return (
    <article className="mx-auto xl:ml-16 xl:mr-64 max-w-6xl pt-4 pb-12 text-[18px] leading-8 px-4 md:px-8 lg:px-10">
      <AutoTableOfContents label={locale === "zh" ? "本文目录" : undefined} />

      <header className="mb-6">
        <BlogCategoryLabel category={blogConfig.category} />
        <h1 className="text-3xl md:text-4xl font-bold mb-3 leading-tight">
          {displayTitle}
        </h1>

        <div className="flex items-center justify-between gap-3 text-sm text-gray-500">
          <div>
            {tNamespace ? tNamespace(slug === 'mbti-character-generator' || slug === 'content-tagging-system' ? "publishedDate" : "date", { defaultValue: "Latest Article" }) : "Latest Article"} • {" "}
            {tNamespace ? tNamespace("readTime", { defaultValue: "5 min read" }) : "5 min read"}
          </div>
          <ShareButton url={locale === "zh" ? `/zh/blog/${slug}` : `/blog/${slug}`} ariaLabel={locale === "zh" ? "分享" : "Share"} compact />
        </div>
      </header>

      {/* Examples surfaced near the TOP for WC poster posts — visual-first,
          with a generate path above the fold. These posts are ~70% of blog DAU
          and ~88% bounce; the example cards otherwise render only at the bottom
          after ~2,000 words. blogSlug is hardcoded to "world-cup-popular" — the
          WC popular-rail groupKey prefix shared across all 8 WC_BLOG_SLUGS —
          rather than the page slug (only the WC hub has its own nanoTemplates;
          the other 7 WC posts pool from this shared world-cup-popular rail).
          The branded eyebrow + description match the section's original mid-page
          treatment in GenericBlogContent (now removed to keep only one render).
          See docs/dau-activation-analysis-2026-06-12.md. */}
      {WC_BLOG_SLUGS.has(slug) && (
        <section id="popular-wc-templates" className="mb-8">
          <div className="text-center mb-8">
            <span className="inline-block px-3 py-1 text-sm font-semibold text-amber-700 bg-amber-100 rounded-full mb-3">
              POPULAR WC TEMPLATES
            </span>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              World Cup Template Examples
            </h2>
            <p className="text-gray-700 max-w-2xl mx-auto">
              Country posters, player cards, brackets, host-city miniatures, and trophy infographics — generate your own from any of these templates.
            </p>
            <div className="w-20 h-1 bg-gradient-to-r from-amber-500 to-orange-500 mx-auto rounded-full mt-3"></div>
          </div>
          <NanoBananaExamples locale={locale} blogSlug="world-cup-popular" />
        </section>
      )}

      {/* Body region with hero image floated right on desktop so text
          wraps around it. On mobile the image renders centered above the
          body in normal block flow. overflow-hidden on the wrapper acts
          as a clearfix for the float. */}
      <div className="overflow-hidden">
        {/* Hero is adaptive to source aspect ratio — no forced shape,
            no cropping. Wrapper provides max width (max-w-lg/xl) +
            max height (max-h-96 = 384px) constraints. The image renders
            at its natural aspect, shrinking proportionally whichever
            constraint hits first:
              - horizontal 16:9 → fills width (576px × 324px on desktop)
              - 3:4 vertical → fills height (288px × 384px on desktop)
              - 1:1 square → fills height (384px × 384px on desktop)
            Visual area roughly matched across orientations; nothing is
            cropped. */}
        {slug !== 'agentic-generative-capability' && (
        <div className="mb-4 mx-auto max-w-lg md:max-w-xl md:float-right md:ml-6 md:mx-0 flex items-center justify-center">
          {/* WC blogs: wrap hero in a link to the most relevant WC topic
              page (parent /topics/world-cup or country-specific). Hero is
              the largest clickable surface on the article, so this
              promotes the topic page as the natural next step. Added
              2026-06-09. */}
          {(() => {
            const heroNode = useMermaidThumbnail ? (
              <DynamicThumbnail
                slug={thumbnailType || slug}
                title={displayTitle}
                category={blogConfig.category}
                existingImage={blogConfig.image}
                forceType="mermaid"
              />
            ) : (
              <CdnImage
                src={blogConfig.image}
                alt={displayTitle}
                width={672}
                height={448}
                className="block max-w-full max-h-96 w-auto h-auto rounded-lg shadow hover:opacity-90 transition-opacity"
              />
            );
            const wcTopic = WC_BLOG_HERO_TOPIC[slug];
            // Hero link resolution order (2026-06-12):
            // 1. WC blog → /topics/<wcTopic> (high-CVR jump to the topic page)
            // 2. blogs.json entry has an explicit heroLink field — use it
            // 3. Auto-derive from blogConfig.image when it points at
            //    /images/nano_insp/<example-id>.jpg — lookup the template
            //    via NANO_EXAMPLE_TO_TEMPLATE and route to the example page.
            //    Covers the existing catalog retroactively with no per-blog
            //    blogs.json edits.
            // 4. Fall through to non-linked hero.
            const explicitHero = (blogData as { heroLink?: string } | undefined)?.heroLink;
            const autoHero = deriveHeroLinkFromImage(blogConfig.image);
            const heroHref = wcTopic
              ? `/${locale}/topics/${wcTopic}`
              : (explicitHero ? `/${locale}${explicitHero}`
                 : (autoHero ? `/${locale}${autoHero}` : null));
            if (heroHref) {
              return (
                <a href={heroHref} className="relative block group">
                  {heroNode}
                  {/* Hover affordance — corner arrow badge fades in on
                      hover. Universal "click to navigate" cue, no
                      translation needed. pointer-events-none so it
                      doesn't intercept the link click. */}
                  <span
                    className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-white/95 shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all duration-200 pointer-events-none"
                    aria-hidden="true"
                  >
                    <svg className="w-4 h-4 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </span>
                </a>
              );
            }
            return heroNode;
          })()}
        </div>
        )}

        {/* Dynamic content rendering based on slug */}
        {(slug.startsWith('translate-youtube-video') || slug === 'ai-youtube-video-translator' || slug === 'translate-youtube-video-to-english') && (
          <YoutubeTranslationContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === 'voice-cloning-tools' && (
          <VoiceCloningToolsContent slug={slug} t={safeT} locale={locale} />
        )}
        {((slug.startsWith('voice-cloning') && slug !== 'voice-cloning-tools') || slug === 'what-is-voice-cloning' || slug === 'f5-tts-voice-cloning') && (
          <VoiceCloningContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug.includes('asl') && (
          <AslTranslationContent slug={slug} t={t} tEn={tEn} locale={locale} />
        )}
        {(slug === 'chinese-herbal-medicine-visual-guide' || slug === 'evolution-timelines-visualization' || slug === 'chinese-costume-history-infographic') && (
          <NanoTemplateContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === 'nano-banana-prompt-ecosystem' && (
          <NanoBananaContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === 'video-transcription-business-guide' && (
          <VideoTranscriptionContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === '10-prompting-tips-nano-banana' && (
          <TenPromptingTipsNanoBananaContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === 'curify-nano-banana-template-tips' && (
          <TenPromptingTipsNanoBananaContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === '10-prompting-tips-video-generation' && (
          <TenPromptingTipsVideoGenerationContent slug={slug} t={safeT} arrayData={arrayData} locale={locale} />
        )}
        {slug === 'lip-sync-business-guide' && (
          <LipSyncContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === 'lip-sync-technical-deep-dive' && (
          <LipSyncTechnicalContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === 'image-generation-model-comparison' && (
          <ImageGenerationModelComparisonContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === 'ai-content-distribution-system' && (
          <AiContentDistributionSystemContent slug={slug} t={tNamespace || safeT} locale={locale} />
        )}
        {slug === 'what-is-infographics' && (
          <InfographicContent slug={slug} t={safeT} locale={locale} arrayData={arrayData} />
        )}
        {slug === 'image-to-narrative-video' && (
          <ImageToNarrativeVideoContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === 'series-infographic-vs-notebooklm' && (
          <SeriesInfographicVsNotebookLMContent slug={slug} t={safeT} locale={locale} />
        )}
        {slug === 'mbti-character-generator' && (
          <MBTICharacterGeneratorContent tNamespace={tNamespace} />
        )}
        {slug === 'content-tagging-system' && (
          <ContentTaggingSystemContent tNamespace={tNamespace} />
        )}
        {slug === 'bilingual-ai-flashcards-early-childhood-education' && (
          <BilingualFlashcardsContent 
            hasKey={hasKey}
            safeT={safeT}
            formatContent={formatContent}
            getVideoDubbingUrl={getVideoDubbingUrl}
            locale={locale}
          />
        )}
        {slug === 'ugc-video-translation-scaling-tiktoks-shorts-global-markets' && (
          <UGCVideoTranslationContent
            hasKey={hasKey}
            safeT={safeT}
            formatContent={formatContent}
            getVideoDubbingUrl={getVideoDubbingUrl}
            locale={locale}
          />
        )}
        {slug === 'ai-faceless-channel-pipeline' && (
          <AIFacelessChannelPipelineWrapper slug={slug} t={safeT} locale={locale} />
        )}
        {slug === 'agentic-generative-capability' && (
          <AgenticGenerativeCapabilityContent slug={slug} t={safeT} locale={locale} />
        )}

        {slug === 'video-to-learning-pack' && (
          <figure className="my-6 max-w-2xl mx-auto">
            <h2 className="text-xl font-semibold mb-3 text-gray-900">Watch: turn a video into a worksheet pack in 30 seconds</h2>
            <CdnVideo
              src={locale === 'zh' ? '/video/blog/video-to-learning-pack-cn.mp4' : '/video/blog/video-to-learning-pack-en.mp4'}
              poster={cdn('/images/blog/video-to-learning-pack/demo-poster.jpg')}
              controls
              preload="none"
              playsInline
              className="w-full rounded-lg shadow"
            />
            <figcaption className="text-sm text-gray-500 mt-2 text-center">A video → bilingual subtitles, word cards, a quiz, the script, a character map, and speaking practice.</figcaption>
          </figure>
        )}

        {/* Original blog posts - use generic content renderer */}
        {!slug.startsWith('translate-youtube-video') &&
         slug !== 'ai-youtube-video-translator' &&
         !slug.startsWith('voice-cloning') &&
         slug !== 'what-is-voice-cloning' &&
         slug !== 'f5-tts-voice-cloning' &&
         !slug.includes('asl') &&
         slug !== 'chinese-herbal-medicine-visual-guide' &&
         slug !== 'evolution-timelines-visualization' &&
         slug !== 'chinese-costume-history-infographic' &&
         slug !== 'nano-banana-prompt-ecosystem' &&
         slug !== 'video-transcription-business-guide' &&
         slug !== '10-prompting-tips-nano-banana' &&
         slug !== '10-prompting-tips-video-generation' &&
         slug !== 'ai-faceless-channel-pipeline' &&
         slug !== 'bilingual-ai-flashcards-early-childhood-education' &&
         slug !== 'ugc-video-translation-scaling-tiktoks-shorts-global-markets' &&
         slug !== 'lip-sync-business-guide' &&
         slug !== 'lip-sync-technical-deep-dive' &&
         slug !== 'image-generation-model-comparison' &&
         slug !== 'ai-content-distribution-system' &&
         slug !== 'what-is-infographics' &&
         slug !== 'image-to-narrative-video' &&
         slug !== 'series-infographic-vs-notebooklm' &&
         slug !== 'mbti-character-generator' &&
         slug !== 'content-tagging-system' &&
         slug !== 'agentic-generative-capability' && (
          <GenericBlogContent
            hasKey={hasKey}
            safeT={safeT}
            richT={richT}
            formatContent={formatContent}
            getVideoDubbingUrl={getVideoDubbingUrl}
            locale={locale}
            slug={slug}
          />
        )}
      </div>

      {/* Adds a "Copy prompt" button to each <pre> prompt block (client-side,
          post-hydration) — the copy-prompt escape hatch for blog readers. */}
      <CodeBlockCopyButtons />

      {/* Optional template row — renders when the catalog entry has
          `nanoTemplates`. Filters by groupKey prefix so each post only
          surfaces the cards keyed to its own slug. WC poster posts render this
          near the top instead (above), so skip the bottom copy for them. */}
      {slug === 'video-to-learning-pack' && (
        <div className="max-w-5xl mx-auto px-4 my-8 space-y-10">
          <div>
            <h3 className="text-xl font-semibold mb-4 text-gray-900">The video tools behind each step</h3>
            <ToolsGrid tools={TOOL_REGISTRY.filter((t) => ["bilingual-subtitles","video-transcript-generator","video-summarizer","speech-translator"].includes(t.slug))} />
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-4 text-gray-900">Learning templates to build each asset</h3>
            <ExampleImagesGrid
              locale={locale}
              showCaption
              maxRows={1}
              fixedCols={4}
              items={[
                { id: "template-cartoon-english-vocabulary-flashcards-fruits", title: "Word cards", preview: "/images/nano_insp_preview/template-cartoon-english-vocabulary-flashcards-fruits-prev.jpg", templateId: "template-cartoon-english-vocabulary-flashcards" },
                { id: "template-bilingual-chinese-vocabulary-word-card-poster-shijian-time", title: "Bilingual word card", preview: "/images/nano_insp_preview/template-bilingual-chinese-vocabulary-word-card-poster-shijian-time-prev.jpg", templateId: "template-bilingual-chinese-vocabulary-word-card-poster" },
                { id: "template-educational-flashcard-ontology-mindmap-infographic-animal-learning-card-structure-mindmap", title: "Character map", preview: "/images/nano_insp_preview/template-educational-flashcard-ontology-mindmap-infographic-animal-learning-card-structure-mindmap-prev.jpg", templateId: "template-educational-flashcard-ontology-mindmap-infographic" },
                { id: "template-hsk-bilingual-reading-text-lesson-poster-hsk1-day-at-school", title: "Reading lesson", preview: "/images/nano_insp_preview/template-hsk-bilingual-reading-text-lesson-poster-hsk1-day-at-school-prev.jpg", templateId: "template-hsk-bilingual-reading-text-lesson-poster" },
              ]}
            />
          </div>
        </div>
      )}

      {blogData?.nanoTemplates?.length > 0 && !WC_BLOG_SLUGS.has(slug) && (
        <NanoBananaExamples locale={locale} blogSlug={slug} />
      )}

      {/* WC 2026 calendar widget — surfaced on WC-themed blog posts
          (8 slugs in WC_BLOG_SLUGS) between the body and the bottom
          CTA. Wrapped at max-w-md to match blog reading column;
          card-sized otherwise. Auto-hides after July 19, 2026. */}
      {WC_BLOG_SLUGS.has(slug) && (
        <div className="my-8 max-w-md mx-auto px-4">
          <WorldCupCalendarCard locale={locale} />
        </div>
      )}

      {/* Unified CTA — picks the right tool / coaching / contact target based
          on the post's category, with a per-slug override for creator-tools
          posts that map to a specific tool. Single source of truth for the
          bottom-of-post CTA; the duplicate in-body strips that used to sit
          right above this have been stripped from the content components. */}
      {blogConfig.category && (
        <BlogCTACard
          primary={slug === "50-world-cup-2026-ai-prompts" && locale === "zh"
            ? { label: "制作球队海报", description: "选一支球队，试试竖版群像构图。", href: "/zh/nano-template/celebrity-movie-group-poster" }
            : ["ai-packaging-design-guide", "ai-industrial-design-concept-review"].includes(slug) ? { label: safeT("ctaText"), description: safeT("ctaDescription", safeT("intro")), href: `/${locale}/nano-template/${slug === "ai-packaging-design-guide" ? "food-product-packaging-design" : "industrial-design-concept-sketch"}` } : undefined}
          category={blogConfig.category}
          slug={slug}
          locale={locale}
        />
      )}

      {/* W1.3 — Blog → topic hub footer row. Channels the 76% blog
          click share into /topics/* via a per-slug-curated + category-
          derived mapping. See utils/blog-related-hubs.ts. */}
      <BlogRelatedHubs
        locale={locale}
        slug={slug}
        category={blogConfig.category}
      />

      {/* Related Blogs */}
      <RelatedBlogs currentSlug={slug} locale={locale} />

    </article>
  );
}
