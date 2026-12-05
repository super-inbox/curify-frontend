import type { Metadata } from "next";
import BlogCategoryLabel from "@/app/[locale]/_components/BlogCategoryLabel";
import BlogCTACard from "@/app/[locale]/_components/BlogCTACard";
import { RecentBlogHero } from "@/app/[locale]/_components/RecentBlogEngagement";
import RelatedBlogs from "@/app/[locale]/_components/RelatedBlogs";
import { getCanonicalUrl, getLanguagesMap } from "@/lib/canonical";
import { recentBlogEntries } from "@/lib/recent-blog-entries";
import blogs from "@/public/data/blogs.json";
import BlogInlineClickTracker from "../[slug]/components/BlogInlineClickTracker";
import { PublishingWorkflowBody } from "./article";

const slug = "social-media-publishing-workflow";
const route = `/blog/${slug}`;
const article = blogs.find((blog) => blog.slug === slug)!;
const hero = recentBlogEntries[slug];

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const canonical = getCanonicalUrl("en", route);
  return {
    title: { absolute: `${article.title} | Curify` },
    description: article.metaDescription,
    alternates: {
      canonical,
      languages: getLanguagesMap(route, article.locales),
    },
    robots: { index: locale === "en", follow: true },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.metaDescription,
      url: canonical,
      publishedTime: article.lastmod,
      images: [{ url: new URL(hero.image, canonical).href, ...hero.imageSize, alt: hero.en[0] }],
    },
  };
}

export default function SocialMediaPublishingWorkflow() {
  return (
    <div className="mx-auto max-w-5xl px-1 py-10 sm:px-6 md:py-16">
      <BlogInlineClickTracker blogSlug={slug}>
        <article
          lang="en"
          className="text-base leading-7 text-slate-800 md:text-lg md:leading-8
            [&_a]:text-purple-700 [&_a]:underline [&_a]:underline-offset-2
            [&_h2]:mb-4 [&_h2]:mt-11 [&_h2]:text-2xl [&_h2]:font-semibold
            [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold
            [&_p]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-slate-100
            [&_pre]:p-4 [&_pre]:text-sm"
        >
          <header>
            <BlogCategoryLabel slug={slug} />
            <h1 className="my-4 text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
              {article.title}
            </h1>
            <p className="text-sm text-slate-600">
              Curify · <time dateTime={article.lastmod}>{article.date}</time> · {article.readTime}
            </p>
            <p>The editor exports four videos. By the end of the day, two accounts have posted, one video is still processing, and a fourth is waiting for someone to sign in and publish it. The files are ready. The release status lives in three different places.</p>
          </header>
          <RecentBlogHero slug={slug} locale="en" ctaFirst />
          <PublishingWorkflowBody />
        </article>
      </BlogInlineClickTracker>
      <BlogCTACard
        category={hero.category}
        slug={slug}
        locale="en"
        primary={{
          label: "Discuss your publishing workflow",
          description: "Tell us which accounts you publish to and where scheduling, archiving or reporting takes time.",
          href: "/contact",
        }}
      />
      <RelatedBlogs currentSlug={slug} locale="en" />
    </div>
  );
}
