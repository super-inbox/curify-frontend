import type { Metadata } from "next";
import messages from "@/messages/en/blog.json";
import blogs from "@/public/data/blogs.json";
import { getCanonicalUrl, getLanguagesMap } from "@/lib/canonical";
import { CDN_BASE } from "@/lib/constants";
import { EditorialFooter } from "@/app/[locale]/_components/EditorialBlogEngagement";
import GenericBlogContent from "@/app/[locale]/(public)/blog/[slug]/components/GenericBlogContent";
import { formatContent } from "@/app/[locale]/(public)/blog/[slug]/utils/content-formatters";
import { getVideoDubbingUrl } from "@/app/[locale]/(public)/blog/[slug]/utils/blog-helpers";

const slug = "ai-industrial-design-concept-review";
const route = `/blog/${slug}`;
const article = blogs.find(blog => blog.slug === slug)!;
const copy: Record<string, string> = messages.blog.aiIndustrialDesignConceptReview;
const target = "/nano-template/industrial-design-concept-sketch";
const image = `${CDN_BASE}${article.image}`;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const canonical = getCanonicalUrl("en", route);
  return {
    title: { absolute: `${copy.title} | Curify Studio` },
    description: copy.metaDescription,
    alternates: { canonical, languages: getLanguagesMap(route, article.locales) },
    robots: { index: locale === "en", follow: true },
    openGraph: { type: "article", title: copy.title, description: copy.metaDescription, url: canonical, images: [{ url: image }], publishedTime: article.lastmod },
  };
}

export default function IndustrialDesignConceptReview() {
  return <article lang="en" className="mx-auto xl:ml-16 xl:mr-64 max-w-6xl pt-4 pb-12 text-[18px] leading-8 px-4 md:px-8 lg:px-10">
    <header className="mb-6">
      <p className="text-sm text-gray-500">Design &amp; Branding</p>
      <h1 className="text-3xl md:text-4xl font-bold mb-3 leading-tight">{copy.title}</h1>
      <p className="text-sm text-gray-500"><time dateTime={article.lastmod}>{copy.date}</time> · {copy.readTime}</p>
    </header>
    <div className="overflow-hidden">
      <a href={article.heroLink} aria-label="Inspect the accepted mountain-bike concept" className="mb-4 mx-auto max-w-lg md:max-w-xl md:float-right md:ml-6 md:mx-0 flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={copy.title} width={672} height={448} fetchPriority="high" className="block max-w-full max-h-96 w-auto h-auto rounded-lg shadow hover:opacity-90 transition-opacity" />
      </a>
      <GenericBlogContent slug={slug} locale="en" trackInteractions={false}
        hasKey={key => Object.prototype.hasOwnProperty.call(copy, key)}
        safeT={(key, fallback = "") => copy[key] ?? fallback}
        formatContent={formatContent} getVideoDubbingUrl={getVideoDubbingUrl} />
    </div>
    <EditorialFooter slug={slug} locale="en" primary={{ label: copy.ctaText, description: copy.ctaDescription, href: target }} />
  </article>;
}
